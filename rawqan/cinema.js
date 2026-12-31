/* 🎬 سينما روقان داخل نظارة الجوال: فيلمك أنت على شاشة ضخمة قدّامك، بصالة سينما من تصميمنا أو تحت النجوم.
   - الفيلم من apps/shared/movie.js (ملف من جوالك أو رابط مباشر)، والنظارة والقوائم من vr.js والمحرّك المشترك.
   - نور الفيلم نفسه يضوّي الكراسي والجدران والستارة: نقرا ٦ ألوان من الصورة ونوزّعها كأنها لمبات.
   - أزرار السماعة: ⏯ يوقّف ويشغّل، ⏭ يقدّم ١٠ ثواني، ⏮ يرجّع. وكل شي ثاني بقائمة داخل الصالة. */
import * as THREE from 'three';
import { App, launch } from './vr.js';
import { PLACES } from './vr-places.js';
import { LIVE } from './live.js';
import { mergeVertices } from '../apps/saeq-albatal/lib/utils/BufferGeometryUtils.js';
import { Build, OUT, cloth, plaster, softBox } from './vr-kit.js';
import { AR, clamp, ease, pct, wrapA } from '../apps/shared/phone-vr.js';
import { aspect, hms, paintSub, ERR, MUTE } from '../apps/shared/movie.js';

const V3 = THREE.Vector3, v3 = (x, y, z) => new V3(x, y, z), PI = Math.PI, KEY = 'rawqan_cine', T = (s) => AR(hms(s));
const D = 9.4, SIZES = [40, 48, 56, 64, 72, 82, 94], SPD = [0.75, 1, 1.25, 1.5], SUB_K = [0.8, 1, 1.25, 1.5], SUB_NM = ['صغير', 'وسط', 'كبير', 'أكبر'];
const HALL = { id: 'hall', e: '🎬', n: 'صالة السينما' }, DARK = { id: 'dark', e: '🌑', n: 'ظلام تام' }, OPEN = ['camp', 'moon', 'aurora'];
const WHERE = [HALL, DARK, ...OPEN.map((i) => LIVE.find((s) => s.id === i)).filter(Boolean)];
/* مكان الشاشة بكل مكان: كم فوق نظرك (متر)، وأكبر مقاس يناسبه */
const SPOT = { hall: { y: 0.3, max: 4 }, dark: { y: 0, max: 6 }, camp: { y: 3.2, max: 4 }, moon: { y: 2.4, max: 5 }, aurora: { y: 2.6, max: 4 } };
const okI = (v, n, d) => (Number.isInteger(v) && v >= 0 && v < n ? v : d);
function prefs() { let o = null; try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { o = null; } o = o && typeof o === 'object' ? o : {}; return { sz: okI(o.sz, SIZES.length, 3), pl: WHERE.some((w) => w.id === o.pl) ? o.pl : 'hall', lt: okI(o.lt, 2, 0), ss: okI(o.ss, 4, 1), sy: okI(o.sy, 2, 0), ct: okI(o.ct, 2, 1), vol: Number.isFinite(o.vol) ? clamp(o.vol, 0, 1) : 1 }; }

export const openFilm = (film, h) => launch(() => new Cinema(h, film), prefs().pl, h);

/* ---------- الصورة ----------
   نقرا الفيلم بأربع عيّنات لكل نقطة (الفيلم أدق من شاشة العين، فبدونها الحواف ترجّ)، ونفس ألوانه بالضبط بدون أي فلتر */
const PIC = `uniform sampler2D tV;uniform vec4 uL,uR;uniform vec2 uPx;uniform float uE,uCut,uOn;varying vec2 vUv;varying vec3 vP;
vec3 pic(vec2 q,vec2 dx,vec2 dy){vec4 r=mix(uL,uR,uE);vec2 a=r.xy+uPx,b=r.xy+r.zw-uPx;q=r.xy+q*r.zw;dx*=r.zw;dy*=r.zw;
#define S(o) texture2D(tV,clamp(o,a,b)).rgb
return (S(q+dx*.125+dy*.375)+S(q-dx*.125-dy*.375)+S(q+dx*.375-dy*.125)+S(q-dx*.375+dy*.125))*.25;}`;
const FLAT_F = PIC + `void main(){vec2 q=vec2(vUv.x,(vUv.y-.5)*(1.-uCut)+.5);gl_FragColor=vec4(pic(q,dFdx(q),dFdy(q))*uOn,1.);}`;
/* ١٨٠° و٣٦٠°: الصورة ملفوفة حولك. نقيس الفرق من الاتجاه نفسه عشان ما يطلع خط ورا راسك */
const DOME_F = PIC + `uniform float uH;void main(){vec3 d=normalize(vP);float lo=atan(d.x,-d.z),la=asin(clamp(d.y,-1.,1.));vec2 q=vec2(lo/(uH*2.)+.5,la/3.14159265+.5);vec2 dx=dFdx(q),dy=dFdy(q);dx.x=abs(dx.x)>.3?0.:dx.x;dy.x=abs(dy.x)>.3?0.:dy.x;float e=uH>3.?1.:1.-smoothstep(.485,.5,abs(q.x-.5));gl_FragColor=vec4(pic(q,dx,dy)*uOn*e,1.);}`;
const PIC_V = 'varying vec2 vUv;varying vec3 vP;void main(){vUv=uv;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';

/* ٦ ألوان من الصورة (٣ فوق و٣ تحت) تنحسب بكرت الشاشة، وتوصلنا بعد فريمين بدون ما توقّف الرسم */
class Glow {
  constructor(R, uni) {
    this.R = R; this.rt = new THREE.WebGLRenderTarget(3, 2, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, generateMipmaps: false }); this.px = new Uint8Array(24); this.t = 0; this.L = []; for (let i = 0; i < 6; i++) this.L.push(new V3()); this.W = this.L.map(() => new V3()); this.avg = new V3(); this.lum = 0;
    this.m = new THREE.ShaderMaterial({ uniforms: { tV: uni.tV, uL: uni.uL }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: 'uniform sampler2D tV;uniform vec4 uL;varying vec2 vUv;void main(){vec3 c=vec3(0.);vec2 z=vec2(1./3.,.5),o=floor(vUv/z)*z;for(int j=0;j<6;j++)for(int i=0;i<8;i++){vec2 q=o+z*(vec2(float(i),float(j))+.5)/vec2(8.,6.);c+=pow(texture2D(tV,uL.xy+q*uL.zw).rgb,vec3(2.2));}gl_FragColor=vec4(sqrt(c/48.),1.);}' });
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q); this.c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  read() {
    const R = this.R, gl = R.getContext(), old = R.getRenderTarget(), two = R.capabilities.isWebGL2; if (this.sync) return;
    R.setRenderTarget(this.rt); R.render(this.s, this.c);
    if (two) { if (!this.pbo) this.pbo = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); /* مساحة جديدة كل قراءة: كرت الشاشة ما ينتظر */ gl.bufferData(gl.PIXEL_PACK_BUFFER, 24, gl.STREAM_READ); gl.readPixels(0, 0, 3, 2, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); this.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); } else { R.readRenderTargetPixels(this.rt, 0, 0, 3, 2, this.px); this.got(); }
    R.setRenderTarget(old);
  }
  got() { const p = this.px; for (let i = 0; i < 6; i++) { const f = (k) => 2.6 * Math.pow(p[i * 4 + k] / 255, 1.45); this.W[i].set(f(0), f(1), f(2)); } }
  tick(dt, live, on) {
    const gl = this.R.getContext();
    if (this.sync) { const s = gl.clientWaitSync(this.sync, 0, 0); if (s === gl.ALREADY_SIGNALED || s === gl.CONDITION_SATISFIED) { gl.deleteSync(this.sync); this.sync = null; gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, this.px); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); this.got(); } else if (s === gl.WAIT_FAILED) { gl.deleteSync(this.sync); this.sync = null; } }
    if (live && (this.t -= dt) <= 0) { this.t = 0.07; this.read(); }
    const e = ease(9, dt); this.avg.set(0, 0, 0); for (let i = 0; i < 6; i++) { const L = this.L[i], W = this.W[i]; L.x += (W.x * on - L.x) * e; L.y += (W.y * on - L.y) * e; L.z += (W.z * on - L.z) * e; this.avg.addScaledVector(L, 1 / 6); } this.lum = this.avg.x * 0.21 + this.avg.y * 0.72 + this.avg.z * 0.07;
  }
  dispose() { const gl = this.R.getContext(); if (this.sync) gl.deleteSync(this.sync); if (this.pbo) gl.deleteBuffer(this.pbo); this.rt.dispose(); this.m.dispose(); this.q.geometry.dispose(); }
}

/* ---------- الصالة ---------- */
const LIT_V = `uniform vec3 uZ[6],uP[6],uW;uniform float uA,uH;varying vec3 vE,vC,vN,vV;varying vec2 vUv;
void main(){vUv=uv;vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
p=modelMatrix*p;n=normalize(mat3(modelMatrix)*n);vec3 E=vec3(0.);
for(int i=0;i<6;i++){vec3 d=uP[i]-p.xyz;float q=dot(d,d);vec3 l=d/sqrt(q);E+=uZ[i]*(max(dot(n,l),0.)*.88+.07)*max(l.z,.03)*uA/(q+uA*.13);}
E+=uH*uW*(.42+.38*n.y+.3*abs(n.x));vE=E;vN=n;vV=cameraPosition-p.xyz;
#ifdef USE_COLOR
vC=color;
#else
vC=vec3(1.);
#endif
gl_Position=projectionMatrix*viewMatrix*p;}`;
const DITH = '\ngl_FragColor.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/200.;';
function lit(k, U, o = {}) { const m = k.shade(LIT_V, `varying vec3 vE,vC,vN,vV;varying vec2 vUv;${o.map ? 'uniform sampler2D tM;' : ''}void main(){vec3 c=vC;${o.map ? `float g=texture2D(tM,vUv).g;c*=${o.map};` : ''}${o.sheen ? `float f=1.-abs(dot(normalize(vN),normalize(vV)));c*=1.+${o.sheen.toFixed(2)}*f*f*f;` : ''}gl_FragColor=vec4(c*vE,1.);${OUT}${DITH}}`, { ...U, ...(o.tex ? { tM: { value: o.tex } } : {}) }, { vertexColors: !!o.vc }); m.userData.k = o.k || 1; return m; }

function hall(k, G) {
  const S = new THREE.Scene(), B = new Build(k), U = G.U; S.background = new THREE.Color(0x000000);
  const X = 7.6, Y1 = 6.2, Z0 = -3.7, Z1 = D + 0.45, floorAt = (i) => -0.46 * i, F = floorAt(6) - 0.46;
  const wall = lit(k, U, { tex: cloth(k).map, map: '(.55+.7*g)', k: 0.5, sheen: 1.2 }), hard = lit(k, U, { tex: plaster(k).map, map: '(.7+.5*g)', k: 1.2 }), rug = lit(k, U, { tex: cloth(k).map, map: '(.6+1.5*g)', k: 0.8 });
  /* المدرّج: كل صف أنزل من اللي وراه */
  for (let i = -2; i <= 6; i++) { const y = floorAt(i); B.box(X * 2, 0.5, 1.2, rug, 0, y - 0.25, 1.2 * i, { c: 0x241a2b }); }
  B.box(X * 2, 0.4, Z1 - 7.7, rug, 0, F - 0.2, (Z1 + 7.75) / 2, { c: 0x1d1622 }); B.box(X * 2, 0.34, 1.3, hard, 0, F + 0.17, Z1 - 0.6, { c: 0x120d15 });
  /* السقف والجدار الخلفي وجدار الشاشة */
  B.box(X * 2, 0.2, Z1 - Z0, hard, 0, Y1 + 0.1, (Z0 + Z1) / 2, { c: 0x2c2638 }); B.box(X * 2, Y1 + 1, 0.2, wall, 0, Y1 / 2 + 0.4, Z0 - 0.1, { c: 0x2a2030 }); B.box(X * 2, Y1 - F, 0.2, hard, 0, (Y1 + F) / 2, Z1 + 0.1, { c: 0x060507 });
  /* الجدران: ألواح قماش مايلة شوي ناحية الشاشة، وبينها خيوط نور */
  const n = 9, w = (Z1 - Z0) / n, lines = [];
  for (const s of [-1, 1]) {
    B.box(0.2, Y1 - F + 1, Z1 - Z0, hard, s * (X + 0.32), (Y1 + F) / 2, (Z0 + Z1) / 2, { c: 0x0d0a10 });
    for (let i = 0; i < n; i++) { const z = Z0 + (i + 0.5) * w; B.box(0.09, Y1 - F, w - 0.12, wall, s * (X + 0.04), (Y1 + F) / 2, z, { c: i % 2 ? 0x6a4c74 : 0x5c4670, r: [0, s * 0.17, 0] }); if (i) lines.push([s * (X + 0.02), z - w / 2, s]); }
    /* قاعدة خشب غامقة تنزل مع الدرج */
    for (let i = -2; i <= 7; i++) B.box(0.14, 0.62, 1.22, hard, s * (X - 0.05), Math.max(floorAt(i), F) + 0.31, 1.2 * i, { c: 0x2c1a14 });
  }
  /* عوارض السقف */
  for (let i = 0; i < 6; i++) B.box(X * 2, 0.22, 0.3, hard, 0, Y1 - 0.1, Z0 + 1.2 + i * 2.2, { c: 0x100d15 });
  /* برواز فوق الستارة */
  B.box(X * 2, 0.95, 0.5, wall, 0, Y1 - 0.42, D - 1.15, { c: 0x5a1c30 }); B.box(X * 2, 0.05, 0.54, hard, 0, Y1 - 0.92, D - 1.15, { c: 0xb98a4a });
  B.done(S);
  /* خيوط النور بين الألواح (تخفت مع الفيلم)، وخط هادي بحافة كل درجة */
  { const P = [], Q = [], I = [], add = (a, b, c, d, kd) => { const o = P.length / 3; P.push(...a, ...b, ...c, ...d); Q.push(0, 0, kd, 1, 0, kd, 1, 1, kd, 0, 1, kd); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    for (const [x, z, s] of lines) add([x - s * 0.1, F + 0.6, z - 0.42], [x - s * 0.1, F + 0.6, z + 0.42], [x - s * 0.1, Y1, z + 0.42], [x - s * 0.1, Y1, z - 0.42], 0);
    for (let i = -1; i <= 6; i++) { const y = floorAt(i) - 0.035 + 0.46, z = 1.2 * i - 0.6; for (const s of [-1, 1]) add([s * 5.55, y - 0.05, z + 0.012], [s * 7.4, y - 0.05, z + 0.012], [s * 7.4, y + 0.03, z + 0.012], [s * 5.55, y + 0.03, z + 0.012], 1); }
    const g = k.own(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 3)); g.setIndex(I);
    const m = k.shade('attribute vec3 aQ;varying vec3 q;void main(){q=aQ;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', 'uniform float uH;varying vec3 q;void main(){float x=abs(q.x-.5)*2.;vec3 c;if(q.z<.5){float l=1.-smoothstep(.02,.05,x),h=exp(-x*5.)*(1.-smoothstep(.7,1.,x));c=vec3(1.,.62,.34)*(l*1.5+h*.42)*(.012+uH)*smoothstep(0.,.08,q.y)*(1.-smoothstep(.9,1.,q.y));}else c=vec3(1.,.55,.28)*(.06+.5*uH)*(1.-smoothstep(.75,1.,x))*(1.-smoothstep(.2,1.,abs(q.y-.5)*2.));gl_FragColor=vec4(c,1.);' + OUT + '}', { uH: U.uH }, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const x = new THREE.Mesh(g, m); x.renderOrder = 3; x.frustumCulled = false; S.add(x); }
  /* نجوم السقف: ألياف صغيرة تلمع بهدوء */
  k.motes(S, 230, `P=vec3((aS.x-.5)*${(X * 1.94).toFixed(2)},${(Y1 - 0.02).toFixed(2)},${Z0.toFixed(2)}+aS.y*${(Z1 - Z0 - 1.5).toFixed(2)});Z=.011+.012*aS.z*aS.z;C=mix(vec3(.75,.85,1.),vec3(1.,.86,.66),aS.w);A=(.25+.75*aS.z)*(.7+.3*sin(T*(.4+aS.x)+aS.y*40.))*(.13+uH*.8);`, 'float r=length(q);a=max(0.,1.-r);a*=a;', { d: 'uniform float uH;', u: { uH: U.uH }, add: 1, order: 4, seed: 5 });
  /* الكراسي: كنبات فردية بحواف ناعمة. قطعة وحدة تتكرر بكل الصالة */
  { const parts = [], sb = (w, h, d, r) => softBox(w, h, d, r, 4, 4), C = (g, x, y, z, rx = 0, c = 0x7a2c42) => parts.push([g, [x, y, z], rx, c]), b2 = new Build(k), mt = lit(k, U, { sheen: 1.6 }); mt.userData.k = 1;
    C(sb(0.7, 0.2, 0.66, 0.075), 0, 0.42, 0.06); C(sb(0.7, 0.72, 0.19, 0.08), 0, 0.78, -0.33, -0.16); C(sb(0.56, 0.2, 0.13, 0.06), 0, 1.13, -0.37, -0.16, 0x8a3249); for (const s of [-1, 1]) C(sb(0.17, 0.2, 0.76, 0.07), s * 0.47, 0.6, 0.0, 0, 0x64243a);
    b2.box(1.0, 0.36, 0.62, mt, 0, 0.18, -0.05, { c: 0x150e13 }); for (const [g, p, rx, c] of parts) b2.add(g, mt, p, [rx, 0, 0], 1, { c });
    const t = new THREE.Group(); b2.done(t); const g0 = t.children[0].geometry; g0.deleteAttribute('uv'); const sg = k.own(mergeVertices(g0, 1e-4)), pos = []; for (let i = -2; i <= 6; i++) for (let j = -4; j <= 4; j++) pos.push([j * 1.16, floorAt(i), 1.2 * i]);
    const I = new THREE.InstancedMesh(sg, mt, pos.length), q = new THREE.Object3D(); pos.forEach((p, i) => { q.position.set(...p); q.updateMatrix(); I.setMatrixAt(i, q.matrix); }); I.frustumCulled = false; S.add(I); }
  /* فشار ومشروب على يد الكرسي */
  { const b = new Build(k), m = lit(k, U, {}); b.lathe([[0, 0], [0.055, 0], [0.078, 0.17], [0.073, 0.17], [0.06, 0.02]], m, 0.58, 0.7, 0.2, { c: 0xe8dccb, n: 20 }); for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI; b.box(0.019, 0.155, 0.004, m, 0.58 + Math.sin(a) * 0.0698, 0.787, 0.2 + Math.cos(a) * 0.0698, { c: 0x7a2036, r: [0.135, a, 0] }); }
    let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.066; b.add(new THREE.IcosahedronGeometry(0.0125 + r() * 0.009, 0), m, [0.58 + Math.sin(a) * d, 0.868 + r() * 0.028 + (0.066 - d) * 0.35, 0.2 + Math.cos(a) * d], [r() * 3, r() * 3, 0], 1, { c: i % 4 ? 0xf6e7bd : 0xe8c77a }); }
    b.cyl(0.036, 0.028, 0.15, m, -0.58, 0.775, 0.22, { c: 0x23384a, n: 20 }); b.cyl(0.038, 0.038, 0.012, m, -0.58, 0.855, 0.22, { c: 0xd8dde2, n: 20 }); b.cyl(0.0035, 0.0035, 0.12, m, -0.572, 0.9, 0.22, { c: 0xe25c4a, r: [0, 0, -0.16], n: 8 }); b.done(S); }
  /* الستارة: مخمل بثنيات، تنفتح لما يبدأ الفيلم وتتجمّع بالأطراف */
  { const N = 150, M = 6, P = [], I = [], w2 = N + 1; for (const s of [-1, 1]) { const o = P.length / 3; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) P.push(i / N, j / M, s); for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = o + j * w2 + i, b = a + 1, c = a + w2, d = c + 1; I.push(a, b, c, b, d, c); } }
    const g = k.own(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    const m = k.shade(`uniform vec3 uZ[6],uP[6],uW;uniform float uA,uH,uC;varying vec3 vE;varying float vF;void main(){float u=position.x,s=position.z,w=mix(${(X + 0.12).toFixed(2)},.62,uC),a=mix(.085,.17,uC),f=u*19.*6.2831853+sin(u*11.)*.8;float z=sin(f)*a+sin(u*23.+position.y*2.)*.03;
vec3 p=vec3(s*(${X.toFixed(2)}-u*w),mix(${(F + 0.36).toFixed(2)},${(Y1 - 0.05).toFixed(2)},position.y),${(D - 1.05).toFixed(2)}+z);float dz=cos(f)*a*119./w;vec3 n=normalize(vec3(s*dz,0.,-1.));vec3 E=uH*uW*(.35+.75*max(0.,dot(n,normalize(vec3(-s*.5,.5,-.8)))))*(.55+.6*position.y);
for(int i=0;i<6;i++){vec3 d=uP[i]-p;float q=dot(d,d);E+=uZ[i]*(max(dot(n,d/sqrt(q)),0.)+.05)*uA/(q+uA)*.5;}vE=E;vF=.55+.45*sin(f+3.14159);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    `varying vec3 vE;varying float vF;void main(){gl_FragColor=vec4(vec3(.36,.06,.14)*vE*(.35+.9*vF),1.);${OUT}${DITH}}`, { ...U, uC: G.uC }, { side: THREE.DoubleSide });
    const x = new THREE.Mesh(g, m); x.frustumCulled = false; S.add(x); }
  return { S, eye: v3(0, 1.14, 0), yaw: 0, tick() { /* */ }, look: [] };
}
/* ظلام تام: ولا شي غير الشاشة */
function dark(k) { const S = new THREE.Scene(); S.background = new THREE.Color(0x000000); const g = k.own(new THREE.PlaneGeometry(0.01, 0.01)), m = k.own(new THREE.MeshBasicMaterial({ color: 0 })), x = new THREE.Mesh(g, m); x.position.y = -5; S.add(x); return { S, eye: v3(0, 1.14, 0), yaw: 0, tick() { /* */ }, look: [] }; }

/* ---------- الشاشة وكل اللي عليها ---------- */
const FONT = '"IBM Plex Sans Arabic", system-ui, "Segoe UI", Tahoma, sans-serif';
class Screen {
  constructor(film, R) {
    this.f = film; this.g = new THREE.Group(); this.w = 8; this.h = 4.5;
    const tx = this.tx = new THREE.VideoTexture(film.v); tx.colorSpace = THREE.NoColorSpace; tx.generateMipmaps = false; tx.minFilter = tx.magFilter = THREE.LinearFilter; if (film.v.readyState >= 2) tx.needsUpdate = true;
    const U = this.U = { tV: { value: tx }, uL: { value: new THREE.Vector4(0, 0, 1, 1) }, uR: { value: new THREE.Vector4(0, 0, 1, 1) }, uPx: { value: new THREE.Vector2(0.0005, 0.0005) }, uE: { value: 0 }, uCut: { value: 0 }, uOn: { value: 1 }, uH: { value: PI } };
    const M = (fs, o) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: PIC_V, fragmentShader: fs, toneMapped: false, extensions: { derivatives: true }, ...o });
    this.m = M(FLAT_F, { side: THREE.DoubleSide }); this.dm = M(DOME_F, { side: THREE.BackSide, depthWrite: false });
    this.scr = new THREE.Mesh(new THREE.BufferGeometry(), this.m); this.scr.frustumCulled = false; this.scr.renderOrder = 1; this.g.add(this.scr);
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(60, 64, 40), this.dm); this.dome.frustumCulled = false; this.dome.visible = false; this.dome.renderOrder = -5;
    /* هالة خفيفة ورا الشاشة بلون الفيلم (تريّح العين بالظلام) */
    this.hu = { C: { value: new V3() }, B: { value: new THREE.Vector2(1, 1) } }; this.halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: this.hu, toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'uniform vec2 B;varying vec2 p;void main(){p=position.xy*(B+4.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,0.,1.);}', fragmentShader: 'uniform vec3 C;uniform vec2 B;varying vec2 p;void main(){vec2 d=max(abs(p)-B*.5,0.);float k=max(0.,1.-length(d)*.5);k*=k*k;gl_FragColor=vec4(sqrt(C)*k*.16+(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.067,.0058))))-.5)/255.,1.);}' })); this.halo.position.z = -0.12; this.halo.frustumCulled = false; this.g.add(this.halo);
    /* الترجمة */
    this.sc = document.createElement('canvas'); this.sc.width = 2048; this.sc.height = 560; this.s2 = this.sc.getContext('2d'); this.st = new THREE.CanvasTexture(this.sc); this.st.colorSpace = THREE.SRGBColorSpace; this.st.generateMipmaps = true; this.st.minFilter = THREE.LinearMipmapLinearFilter; this.st.anisotropy = 4;
    this.sub = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.st, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, fog: false })); this.sub.renderOrder = 8; this.sub.frustumCulled = false; this.sub.visible = false; this.g.add(this.sub);
    /* شريط الوقت */
    this.bc = document.createElement('canvas'); this.bc.width = 1536; this.bc.height = 208; this.b2 = this.bc.getContext('2d'); this.bt = new THREE.CanvasTexture(this.bc); this.bt.colorSpace = THREE.SRGBColorSpace;
    this.bar = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.bt, transparent: true, opacity: 0, depthWrite: false, depthTest: false, toneMapped: false, fog: false })); this.bar.renderOrder = 9; this.bar.frustumCulled = false; this.bar.visible = false; this.g.add(this.bar); this.sig = '';
  }
  eye(i) { const u = this.U; if (u.uE.value === i) return; u.uE.value = i; this.m.uniformsNeedUpdate = this.dm.uniformsNeedUpdate = true; }
  /* نبني الشاشة على مقاس الفيلم: منحنية بنعومة، والوسط قدّامك */
  fit(deg, spot, o) {
    const f = this.f, s = f.fmt.s, a = aspect(f.w, f.h, s) / (1 - o.cut), U = this.U, sw = o.sw ? 1 : 0, set = (v, i) => { if (s === 1) v.set(i ? 0.5 : 0, 0, 0.5, 1); else if (s === 2) v.set(0, i ? 0 : 0.5, 1, 0.5); else v.set(0, 0, 1, 1); };
    set(U.uL.value, sw); set(U.uR.value, 1 - sw); U.uCut.value = o.cut; U.uPx.value.set(0.75 / Math.max(2, f.w), 0.75 / Math.max(2, f.h)); this.m.uniformsNeedUpdate = this.dm.uniformsNeedUpdate = true;
    const flat = f.fmt.p === 'flat'; this.scr.visible = this.halo.visible = flat; this.dome.visible = !flat; U.uH.value = f.fmt.p === '180' ? PI / 2 : PI; this.flat = flat;
    let W = 2 * D * Math.tan(deg * PI / 360), H = W / a; const mh = o.mh || 9.5; if (H > mh) { H = mh; W = H * a; } if (!flat) { W = 7; H = 5.6; } this.w = W; this.h = H;
    /* قوس ناعم: الأطراف أقرب لك شوي */
    const Rc = D * 2.6, th = W / Rc, N = 40, M = 4, P = [], T2 = [], I = []; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const u = i / N, t = (u - 0.5) * th; P.push(Math.sin(t) * Rc, (j / M - 0.5) * H, Rc - Math.cos(t) * Rc); T2.push(u, j / M); } for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const q = j * (N + 1) + i; I.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); }
    const g = this.scr.geometry; g.dispose(); const G = this.scr.geometry = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(T2, 2)); G.setIndex(I);
    this.hu.B.value.set(W, H); this.y = flat ? Math.max(spot.y, o.lo == null ? -99 : o.lo + H / 2) : 0; const bw = clamp(W * 0.86, 4.4, 8.2); this.bar.scale.set(bw, bw * 208 / 1536, 1); this.bar.position.set(0, flat ? -H / 2 + bw * 0.074 : -3.4, 0.5); this.draw(o.ss, o.sy); this.sig = '';
  }
  place(eye, yaw) { this.g.position.set(eye.x + Math.sin(yaw) * D, eye.y + this.y, eye.z + Math.cos(yaw) * D); this.g.rotation.y = yaw + PI; this.dome.position.copy(eye); this.dome.rotation.y = yaw + PI; this.g.updateMatrixWorld(true); }
  /* الترجمة: خط واضح بحدّ أسود، سطرين بالعادة، ومقاسها ثابت بعينك مهما كبرت الشاشة */
  draw(ss, sy) {
    const t = this.f.cue, W = 2048, px = 200; this.sub.visible = !!t; if (!t) return; const th = paintSub(this.s2, W, 560, t, Math.round(84 * SUB_K[ss]), Math.min(W - 60, this.w * 0.94 * px));
    this.st.needsUpdate = true; const hh = 560 / px, bot = -this.h / 2; this.sub.scale.set(W / px, hh, 1); this.in = !sy; this.sY = sy ? bot - 0.17 - th / px + hh / 2 : bot + this.h * 0.045 + hh / 2; this.sub.position.set(0, this.sY, 0.45);
  }
  /* الشريط: من اليسار لليمين مثل كل المشغّلات، والمكان اللي تطالعه يطلع وقته */
  bardraw(hu, note) {
    const f = this.f, d = f.dur, t = f.time, q = `${Math.floor(t)}|${hu < 0 ? '' : Math.round(hu * 400)}|${f.paused}|${note}`; if (q === this.sig) return; this.sig = q; const g = this.b2, W = 1536, x0 = 40, x1 = W - 40, y = 58, u = d ? clamp(t / d, 0, 1) : 0; g.clearRect(0, 0, W, 208);
    const rr = (x, w, h, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y - h / 2, w, h, h / 2); g.fill(); }; rr(x0 - 4, x1 - x0 + 8, 24, 'rgba(0,0,0,.55)'); rr(x0, x1 - x0, 14, 'rgba(255,255,255,.28)');
    try { const b = f.v.buffered; for (let i = 0; i < b.length; i++) rr(x0 + (x1 - x0) * b.start(i) / d, Math.max(14, (x1 - x0) * (b.end(i) - b.start(i)) / d), 14, 'rgba(255,255,255,.2)'); } catch (e) { /* */ }
    rr(x0, Math.max(14, (x1 - x0) * u), 14, '#fbbf24'); g.fillStyle = '#fff'; g.beginPath(); g.arc(x0 + (x1 - x0) * u, y, 17, 0, 7); g.fill(); g.font = `700 74px ${FONT}`; g.textBaseline = 'middle'; g.direction = 'ltr'; g.lineWidth = 8; g.strokeStyle = 'rgba(0,0,0,.8)'; const tx = (s, x, al, c) => { g.textAlign = al; g.strokeText(s, x, 146); g.fillStyle = c; g.fillText(s, x, 146); };
    tx(T(t), x0, 'left', '#fff'); tx(d ? T(d) : '', x1, 'right', 'rgba(255,255,255,.8)');
    if (hu >= 0) { const x = x0 + (x1 - x0) * hu; g.strokeStyle = '#7dd3fc'; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y - 34); g.lineTo(x, y + 34); g.stroke(); g.lineWidth = 8; g.strokeStyle = 'rgba(0,0,0,.8)'; tx('⏯ ' + T(hu * d), clamp(x, 480, W - 480), 'center', '#7dd3fc'); } else if (note) { g.direction = 'rtl'; tx(note, W / 2, 'center', '#fde68a'); }
    this.bt.needsUpdate = true;
  }
  /* وين تطالع على الشريط؟ -1 = برّا */
  onBar(o, d) { const m = this.g.matrixWorld, b = this.bar; _a.copy(o).applyMatrix4(_im.copy(m).invert()); _b.copy(d).transformDirection(_im); const t = (b.position.z - _a.z) / _b.z; if (!(t > 0)) return -1; const x = _a.x + _b.x * t, y = _a.y + _b.y * t - b.position.y, hw = b.scale.x / 2; if (Math.abs(y) > b.scale.y * 0.75 || Math.abs(x) > hw * 1.02) return -1; return clamp((x / hw * 768 + 768 - 40) / 1456, 0, 1); }
  dispose() { this.g.removeFromParent(); this.dome.removeFromParent(); for (const m of [this.scr, this.dome, this.halo, this.sub, this.bar]) { m.geometry.dispose(); m.material.dispose(); } this.tx.dispose(); this.st.dispose(); this.bt.dispose(); }
}
const _a = new V3(), _b = new V3(), _im = new THREE.Matrix4();

/* ---------- الربط ---------- */
class Cinema extends App {
  constructor(h, film) {
    super(h); this.f = film; this.K = prefs(); this.turn = 0.34; this.scr = new Screen(film, this.R); this.gl = new Glow(this.R, this.scr.U); this.cut = 0; this.sw = false; this.bs = 0; this.hu = -1; this.act = 9; this.note = ''; this.jump = { n: 0, t: 0 }; this.und = null; this.tg = { k: 'at', id: 'bar', bar: 1, u: 0, d: D, dw: 0, o: null }; this.lq = -9; this.un = 0; this.begun = false; this.uC = { value: 0 };
    const Z = this.gl.L; this.U = { uZ: { value: Z }, uP: { value: Z.map(() => new V3()) }, uA: { value: 8 }, uH: { value: 1 }, uW: { value: new V3(0.62, 0.36, 0.24) } };
    film.on = (e) => this.ev(e); film.vol(this.K.vol); film.v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:1'; film.v.style.setProperty('visibility', 'visible', 'important'); document.body.appendChild(film.v);
  }
  host() {
    const H = super.host(), me = this, rows0 = H.pages; let F = null; const f = () => F || (F = me.f);
    const pp = () => (f().paused ? '▶ كمّل' : '⏸ وقّف');
    return { ...H, title: 'السينما', eye: (cam, i) => me.scr.eye(i), quiet: () => me.idle > 2.6 && !f().paused && !me.busy, dk: () => 3, hint: () => '', rows: () => { if (me.und && me.t < me.und.x) return [{ k: 'pp', t: pp() }, { k: 'un', t: '↩ ' + T(me.und.t) }]; return [{ k: 'pp', t: pp() }]; },
      padHit: (n) => {
        me.idle = 0; const v = (d) => { me.cmd(d > 0 ? 'vo+' : 'vo-'); me.core.say('🔊 ' + pct(f().vol()), 1200); };
        if (n === 14) me.skip(-1); else if (n === 15) me.skip(1); else if (n === 4 || n === 5) { me.cmd(n === 5 ? 'j60+' : 'j60-'); me.note = (n === 5 ? '⏩' : '⏪') + ' دقيقة'; } else if (n === 2) me.cmd('pp'); else if (n === 3) { if (f().cues.length) { me.cmd('son'); me.core.say('💬 الترجمة ' + (f().subOn ? 'شغّالة' : 'طافية'), 1500); } else { me.core.stk = []; me.core.km = true; me.core.page('sub'); } }
        else if (n === 12) v(1); else if (n === 13) v(-1); else if (n === 11) me.lie(); else if (n === 1 || n === 9) me.panel(true); else return false; return true;
      },
      padKeys: () => [['A', 'وقّف وافتح الأزرار'], ['X', 'شغّل أو وقّف'], ['◀ ▶', '١٠ ثواني ورا أو قدّام'], ['LB RB', 'دقيقة ورا أو قدّام'], ['▲ ▼', 'علّ ووطّ الصوت'], ['Y', 'الترجمة'], ['R3', 'أنا مستلقي أو جالس'], ['B', 'القائمة']],
      setRows: () => [[{ k: 'lie', t: me.core.tl ? '🪑 رجّعني جالس' : '🛏️ أنا مستلقي' }]], sndRows: () => [me.core.adj('vo', 'صوت الفيلم ' + pct(f().vol()))],
      look: (o, d) => me.gaze(o, d), fire: (g) => { if (g.bar) me.hop(g.u * f().dur, true); }, dim: () => me.dm, openMenu: () => me.panel(),
      press: (k, g) => { me.idle = 0; if (k === 'sel') { if (g.bar && me.bs > 0.6) me.hop(g.u * f().dur, true); else if (f().paused) me.play(); else { f().pause(); me.panel(true); } } else me.skip(k === 'next' ? 1 : -1); },
      act: (k) => me.cmd(k) || (!/^(pl:|tm:|nx$|snd$|do$|vo|warm)/.test(k) && H.act(k)),
      pages: {
        menu: () => ({ title: f().name, sub: T(f().time) + ' من ' + T(f().dur) + '     ' + me.core.clock(), d: 1.5, down: 0.36, rows: [
          [{ k: 'j60+', t: '⏩ دقيقة' }, { k: 'j10+', t: '⏩ ١٠ ث' }, { k: 'pp', t: pp(), on: true, w: 1.3 }, { k: 'j10-', t: '⏪ ١٠ ث' }, { k: 'j60-', t: '⏪ دقيقة' }],
          [{ k: 'go:sub', t: '💬 الترجمة' }, { k: 'go:scr', t: '🖥️ الشاشة' }, { k: 'go:places', t: '🏞️ المكان' }, { k: 'go:snd', t: '🔊 الصوت' }],
          [f().paused && f().dur ? { k: 'bar', t: '🕘 اختر الوقت' } : { k: 'close', t: '✕ سكّر' }, { k: 'lie', t: me.core.tl ? '🪑 جالس' : '🛏️ مستلقي' }, { k: 'go:set', t: '⚙️ الإعدادات' }, { k: 'exit', t: '🚪 اطلع' }]] }),
        places: () => { const R = []; for (let i = 0; i < WHERE.length; i += 2) R.push(WHERE.slice(i, i + 2).map((s) => ({ k: 'wh:' + s.id, t: s.e + ' ' + s.n, on: s.id === me.id }))); return { title: '🏞️ وين تشوف الفيلم؟', rows: [...R, me.core.bk()], d: 1.4, down: 0.2 }; },
        scr: () => { const m = f().fmt, st = m.s ? [{ k: 'swp', t: 'اعكس العينين', on: me.sw }] : []; return { title: '🖥️ الشاشة', d: 1.4, down: 0.24, rows: [...(m.p === 'flat' ? [me.core.adj('zz', 'الحجم ' + AR(me.size() + 1) + ' من ' + AR(me.spot().max + 1))] : []), [{ k: 'fp', t: 'الصورة: ' + { flat: 'شاشة', 180: 'حولك ١٨٠°', 360: 'حولك ٣٦٠°' }[m.p] }, { k: 'fs', t: 'مجسم: ' + ['لا', 'جنب بعض', 'فوق بعض'][m.s] }, ...st], [...(m.p === 'flat' ? [{ k: 'cut', t: 'الأطراف السودا: ' + (me.K.ct ? 'مخفية' : 'ظاهرة') }] : []), { k: 'lt', t: 'نور الصالة: ' + (me.K.lt ? 'خافت' : 'طافي') }], me.core.bk()] }; },
        sub: () => { const n = f().cues.length; return n ? { title: '💬 الترجمة', sub: f().subName || '', d: 1.4, down: 0.24, rows: [[me.core.tg('son', 'الترجمة', f().subOn), { k: 'ssz', t: 'الخط: ' + SUB_NM[me.K.ss] }, { k: 'ssy', t: 'مكانها: ' + (me.K.sy ? 'تحت الصورة' : 'داخل الصورة') }], me.core.adj('so', 'التوقيت ' + (f().so > 0 ? '＋' : f().so < 0 ? '－' : '') + AR(Math.abs(f().so).toFixed(1)) + ' ث'), me.core.bk()] } : { title: '💬 الترجمة', d: 1.4, down: 0.24, lines: ['ما اخترت ملف ترجمة لهالفيلم', 'اطلع، واختره مع الفيلم (ملف srt أو vtt)', 'وترجع تكمّل من نفس المكان'], rows: [me.core.bk()] }; },
        msg: () => ({ title: me.ms.t, lines: wrap(me.ms.x), d: 1.4, down: 0.24, rows: me.ms.r || [[{ k: 'close', t: '✓ تمام' }, { k: 'exit', t: '🚪 اطلع' }]] }), timer: rows0.timer,
      } };
  }
  sc(id) { return WHERE.find((s) => s.id === id) || HALL; }
  maker(id) { return id === 'hall' ? (k) => hall(k, { U: this.U, uC: this.uC }) : id === 'dark' ? dark : OPEN.includes(id) ? PLACES[id] : null; }
  amb() { if (this.h.playing()) this.h.pause(); }
  arrive(w) { this.K.pl = w; this.keep(); }
  keep() { try { localStorage.setItem(KEY, JSON.stringify(this.K)); } catch (e) { /* */ } }
  save() { this.keep(); }
  tint() { /* ألوان الفيلم مثل ما هي */ }
  hello() { if (!this.begun) this.begin(); }
  spot() { return SPOT[this.id || this.K.pl] || SPOT.dark; }
  size() { return Math.min(this.K.sz, this.spot().max); }
  /* نعلّق الشاشة بالمكان قبل ما ينبني ويترجم */
  prep(pl, k, w) {
    const S = this.scr; pl.S.add(S.g); pl.S.add(S.dome); this.id = w; this.pl = pl; this.refit(pl);
    if (OPEN.includes(w)) { const L = this.lp = new THREE.PointLight(0xffffff, 0, 40, 1.6); L.position.copy(S.g.position); L.position.z -= 1.5; pl.S.add(L); } else this.lp = null;
  }
  refit(pl = this.cur) { if (!pl) return; const s = this.spot(), h = this.id === 'hall'; this.scr.fit(SIZES[this.size()], s, { cut: this.K.ct ? this.cut : 0, sw: this.sw, mh: h ? 7.6 : 11, lo: h ? -4 : null, ss: this.K.ss, sy: this.K.sy }); this.scr.place(pl.eye, pl.yaw); const g = this.scr, P = this.U.uP.value; for (let i = 0; i < 6; i++) P[i].set(((i % 3) - 1) * g.w / 3, (i < 3 ? -0.25 : 0.25) * g.h, 0).applyMatrix4(g.g.matrixWorld); this.U.uA.value = g.w * g.h / 6 * 2.6;
    /* فيلم ١٨٠/٣٦٠: المكان كله يختفي ويبقى الفيلم حولك */
    for (const o of pl.S.children) if (o !== g.g && o !== g.dome && !o.isLight && !/^pvr/.test(o.name)) { if (o.userData.v0 === undefined) o.userData.v0 = o.visible; o.visible = g.flat && o.userData.v0; } }
  drop() { const S = this.scr; S.g.removeFromParent(); S.dome.removeFromParent(); super.drop(); }
  /* البداية: الستارة تنفتح، والأنوار تخفت، ويبدأ الفيلم */
  begin() { this.begun = true; this.go1 = 0; const at = this.f.at0; this.gong(); this.core.say(at ? '🎬 نكمّل من ' + T(at) : '🎬 ' + this.f.name, 3600); if (this.f.err) this.ev('err'); }
  gong() { const ac = this.h.ac(); if (!ac || ac.state !== 'running') return; const t = ac.currentTime; try { [[392, 0], [523.25, 0.55], [659.25, 1.1]].forEach(([q, d]) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = q; g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.05, t + d + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 1.5); o.connect(g); g.connect(ac.destination); o.start(t + d); o.stop(t + d + 1.6); }); } catch (e) { /* */ } }
  play() { this.f.play().then((ok) => { if (!ok && this.on && !this.f.err) this.core.say('المتصفح وقّف الفيلم. اضغط ⏯ مرة ثانية', 3600); }); if (this.core.top()) this.core.shut(); this.act = 0; }
  panel(km) { const c = this.core; c.km = !!km; c.stk = []; c.mem = { menu: 2 }; c.anc = c.hy; c._bk = true; c.page('menu'); c._bk = false; this.act = 0; }
  tell(t, x, r) { this.ms = { t, x, r }; this.core.stk = []; this.core.page('msg'); }
  ev(e) {
    if (!this.on && e !== 'ready') return; const c = this.core;
    if (e === 'cue') this.scr.draw(this.K.ss, this.K.sy); else if (e === 'ready') this.refit(); else if (e === 'err' && this.begun) this.tell('😕 الفيلم ما اشتغل', ERR[this.f.err] || ERR.type); else if (e === 'mute') this.tell('🔇 ما فيه صوت', MUTE);
    else if (e === 'end') this.tell('🎬 خلص الفيلم', 'إن شاء الله عجبك', [[{ k: 'rs', t: '↺ من البداية' }, { k: 'close', t: '✕ سكّر' }, { k: 'exit', t: '🚪 اطلع' }]]); else if (e === 'wait') { this.wt = 0.9; } else if (e === 'go') this.wt = 0; else if (e === 'tap') this.tap = true;
    if ((e === 'play' || e === 'pause') && c.cur === 'menu' && c.top()) c.page('menu');
  }
  /* ⏭ و⏮: ١٠ ثواني، ولو كررتها بسرعة تكبر القفزة */
  skip(d) { const J = this.jump; if (this.t - J.t < 1.1 && J.d === d) J.n++; else J.n = 0; J.t = this.t; J.d = d; const s = J.n > 7 ? 60 : J.n > 3 ? 30 : 10; this.hop((this.f.v.seeking && this.f.to != null ? this.f.to : this.f.time) + d * s); this.note = (d > 0 ? '⏩ ' : '⏪ ') + AR(s) + ' ثانية'; }
  hop(t, big) { const f = this.f; if (!f.ready) return; if (big) this.und = { t: f.time, x: this.t + 14 }; f.seek(t); this.act = 0; this.note = ''; this.nt = 1.6; this.idle = 0; this.scr.sig = ''; }
  gaze(o, d) { if (!this.cur || this.busy || !this.begun || !this.f.paused) { this.hu = -1; return null; } const u = this.f.dur ? this.scr.onBar(o, d) : -1; this.hu = u; if (u < 0) return null; const g = this.tg, q = Math.round(u * 45);
    /* والفيلم واقف: ثبّت نظرك على وقت، أو اضغط ⏯ وأنت تطالعه. وهو شغّال الشريط ما يلقط النظر، عشان ⏯ دايماً يوقّف */
    if (Math.abs(q - this.lq) > 1) { this.lq = q; this.un++; } g.dw = 1; g.id = 'bar' + this.un; g.u = u; return g; }
  cmd(k) {
    const f = this.f, c = this.core; this.idle = 0;
    if (k === 'pp') { if (f.paused) this.play(); else { f.pause(); if (!c.top()) this.act = 0; } return true; }
    if (/^j\d+[+-]$/.test(k)) { this.hop((f.v.seeking && f.to != null ? f.to : f.time) + parseInt(k.slice(1), 10) * (k.endsWith('+') ? 1 : -1)); setTimeout(() => this.on && c.cur === 'menu' && c.top() && c.page('menu'), 120); return true; }
    if (k === 'un') { if (this.und) { f.seek(this.und.t); this.und = null; this.act = 0; } return true; }
    if (k === 'rs') { c.shut(); f.seek(0); this.play(); return true; }
    if (k.startsWith('wh:')) { c.shut(); if (f.fmt.p !== 'flat') { c.say('الفيلم حولك من كل جهة، فالمكان ما يبان', 3000); return true; } this.go(k.slice(3)); return true; }
    if (k === 'vo+' || k === 'vo-') { this.K.vol = f.vol(f.vol() + (k === 'vo+' ? 0.1 : -0.1)); this.keep(); this.re(); return true; }
    if (k === 'zz+' || k === 'zz-') { this.K.sz = clamp(this.size() + (k === 'zz+' ? 1 : -1), 0, this.spot().max); return this.up(); }
    if (k === 'cut') { this.K.ct = this.K.ct ? 0 : 1; return this.up(); }
    if (k === 'bar') { c.shut(); this.act = 0; c.say('طالع الشريط على الوقت اللي تبيه', 2600); return true; }
    if (k === 'swp') { this.sw = !this.sw; return this.up(); }
    if (k === 'fs') { f.fmt.s = (f.fmt.s + 1) % 3; f.save(); return this.up(); }
    if (k === 'fp') { f.fmt.p = { flat: '180', 180: '360', 360: 'flat' }[f.fmt.p]; f.save(); return this.up(); }
    if (k === 'lt') { this.K.lt = this.K.lt ? 0 : 1; return this.up(); }
    if (k === 'son') { f.subOn = !f.subOn; f.sub(true); this.re(); return true; }
    if (k === 'ssz') { this.K.ss = (this.K.ss + 1) % 4; return this.up(); }
    if (k === 'ssy') { this.K.sy = this.K.sy ? 0 : 1; return this.up(); }
    if (k === 'so+' || k === 'so-') { f.so = Math.round((f.so + (k === 'so+' ? 0.5 : -0.5)) * 10) / 10; f.sub(true); f.save(); this.re(); return true; }
    return false;
  }
  /* الأطراف السودا فوق وتحت (مدموجة بكثير من الأفلام): نقيسها من الصورة نفسها ونخفيها، ولو الفيلم رجع يستخدمها نرجّعها فوراً */
  bars() {
    const f = this.f, s = f.fmt.s, H = 240; if (!this.K.ct || f.fmt.p !== 'flat' || !f.w) return; if (!this.pc) { const c = document.createElement('canvas'); c.width = 16; c.height = H; this.pc = c.getContext('2d', { willReadFrequently: true }); this.vt = []; }
    let d; try { this.pc.drawImage(f.v, 0, 0, s === 1 ? f.w / 2 : f.w, s === 2 ? f.h / 2 : f.h, 0, 0, 16, H); d = this.pc.getImageData(0, 0, 16, H).data; } catch (e) { this.K.ct = 0; return; }
    const row = (y) => { let m = 0; for (let x = 0; x < 16; x++) { const i = (y * 16 + x) * 4; m = Math.max(m, d[i], d[i + 1], d[i + 2]); } return m; }; let a = 0, b = 0; while (a < H / 3 && row(a) < 20) a++; while (b < H / 3 && row(H - 1 - b) < 20) b++;
    if (a >= H / 3 || b >= H / 3) return; const n = Math.min(a, b), now = Math.round(this.cut * H / 2); if (now && n < now - 3) { this.cut = 0; this.vt = []; this.bt = 90; this.refit(); return; } if (now || Math.abs(a - b) > 5) return;
    const V = this.vt; V.push(n); if (V.length > 3) V.shift(); if (V.length === 3 && Math.max(...V) - Math.min(...V) <= 2) { this.bt = 5; const q = Math.min(...V); if (q > 4) { this.cut = q * 2 / H; this.refit(); } }
  }
  up() { this.keep(); this.refit(); this.re(); return true; }
  /* كل فريم */
  tock(dt) {
    const f = this.f, S = this.scr, c = this.core, play = !f.paused, fl = this.cur; f.tick(dt); this.act += dt; this.had = false; this.night = 0;
    if (this.begun && this.go1 != null) { this.go1 += dt; if (this.go1 > 2.1) { this.go1 = null; if (!f.err) { this.act = 9; f.play(); } } }
    if (play && fl && f.v.readyState >= 2 && (this.bt = (this.bt || 0) - dt) <= 0) { this.bt = 0.8; this.bars(); }
    /* الستارة ونور الصالة والصورة تطلع بنعومة */
    if (this.begun) this.uC.value = Math.min(1, this.uC.value + dt * 0.34 * (0.25 + 1.6 * Math.sin(PI * clamp(this.uC.value, 0.02, 0.98))));
    const hl = !this.begun ? 1 : this.go1 != null ? 0.5 : play ? (this.K.lt ? 0.16 : 0.05) : 0.4; this.U.uH.value += (hl - this.U.uH.value) * ease(hl > this.U.uH.value ? 1.4 : 0.9, dt);
    const on = this.begun && f.ready ? 1 : 0; S.U.uOn.value += (on - S.U.uOn.value) * ease(1.6, dt); this.gl.tick(dt, fl && f.ready && f.v.readyState >= 2, S.U.uOn.value);
    S.hu.C.value.copy(this.gl.avg).multiplyScalar(0.5); S.halo.visible = S.flat && this.id !== 'hall'; if (this.lp) { const a = this.gl.avg, m = Math.max(a.x, a.y, a.z, 1e-3); this.lp.color.setRGB(a.x / m, a.y / m, a.z / m); this.lp.intensity = m * 26 * (S.flat ? 1 : 0); }
    /* الشريط يطلع لما توقّف أو تقدّم أو تطالع مكانه */
    const near = this.hu >= 0, want = this.begun && !this.busy && !c.top() && f.dur && (!play || this.act < 3 || near) ? 1 : 0; this.bs += (want - this.bs) * ease(want ? 9 : 5, dt); S.bar.visible = this.bs > 0.02; S.bar.material.opacity = this.bs; if ((this.nt = (this.nt || 0) - dt) < 0) this.note = ''; this.wt = this.wt > 0 && play ? this.wt - dt : 0;
    if (S.sub.visible && S.in) S.sub.position.y = S.sY + (S.flat ? this.bs * S.bar.scale.y * 0.95 : 0); if (S.bar.visible) S.bardraw(near && this.bs > 0.5 ? this.hu : -1, this.note);
    if (play && this.wt > 0 && this.wt < 0.1 && f.src) { this.wt = 0; c.say('⏳ الرابط يحمّل…', 1800); }
    /* حساس الجوال ينحرف شوي شوي مع الوقت: وأنت مستمتع نرجّع الشاشة قدّامك ببطء ما تحس فيه */
    if (play && this.idle > 6 && fl) { const e = wrapA(c.hy - fl.yaw); if (Math.abs(e) > 0.05 && Math.abs(e) < 0.3) c.yo = wrapA(c.yo - Math.sign(e) * 0.0035 * dt); }
  }
  off() { const f = this.f; f.on = () => {}; f.pause(); f.save(); if (this.cur) { this.scr.g.removeFromParent(); this.scr.dome.removeFromParent(); } this.scr.dispose(); this.gl.dispose(); this.id = ''; super.off(); }
}
const wrap = (s) => { const L = []; let c = ''; for (const w of String(s).split(' ')) { if ((c + ' ' + w).length > 40 && c) { L.push(c); c = w; } else c = c ? c + ' ' + w : w; } if (c) L.push(c); return L.slice(0, 5); };
