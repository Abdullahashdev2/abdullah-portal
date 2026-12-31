/* 🧰 عدّة بناء أماكن روقان للنظارة: خامات وسماوات تنرسم مرة وحدة على كرت الشاشة (بدون أي ملف صورة)،
   ونار وماء ومطر وثلج يتحركون على كرت الشاشة نفسه. كل شي هنا من تصميمنا. */
import * as THREE from 'three';
import { mergeGeometries } from '../apps/saeq-albatal/lib/utils/BufferGeometryUtils.js';
import { GL_FN } from './live.js';

const V3 = THREE.Vector3, ADD = THREE.AdditiveBlending;
/* pn/pf: ضجيج يتكرر بدون خط واضح (للخامات). n3/f3: ضجيج ثلاثي للسما (بدون خط خلفك). eq/dirOf: اتجاه ↔ مكان بصورة السما */
export const FN = GL_FN + `
float pn(vec2 p,vec2 k){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 a=mod(i,k),b=mod(i+1.,k);return mix(mix(h21(a),h21(vec2(b.x,a.y)),f.x),mix(h21(vec2(a.x,b.y)),h21(b),f.x),f.y);}
float pf(vec2 u,vec2 k){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*pn(u*k,k);k*=2.;a*=.5;}return s;}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1.,0.,0.)),f.x),mix(h31(i+vec3(0.,1.,0.)),h31(i+vec3(1.,1.,0.)),f.x),f.y),mix(mix(h31(i+vec3(0.,0.,1.)),h31(i+vec3(1.,0.,1.)),f.x),mix(h31(i+vec3(0.,1.,1.)),h31(i+1.),f.x),f.y),f.z);}
float f3(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
vec2 eq(vec3 d){return vec2(atan(d.x,d.z)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5);}
vec3 dirOf(vec2 u){float a=(u.x-.5)*6.2831853,b=(u.y-.5)*3.14159265;return vec3(sin(a)*cos(b),sin(b),cos(a)*cos(b));}
/* سلسلة جبال حولك: الارتفاع (بالزاوية) عند اتجاه a، تلتف بدون خط */
float mount(float a,float f,float s){vec2 c=vec2(sin(a),cos(a))*f;return f3(vec3(c,s));}
vec3 cell(vec2 p,vec2 k){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y)),c=mod(i+o,k);vec2 q=o+.15+.7*h22(c)-f;float d=dot(q,q);if(d<a){b=a;a=d;id=h21(c+3.);}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b)-sqrt(a),id);}
`;
/* نهاية كل رسمة: نفس ألوان باقي المشهد */
export const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const FSV = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';

/* مولّد أرقام ثابت: المكان يطلع نفسه كل مرة */
export function rng(s) { return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hh = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function vnoise(x, y) { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (hh(i, j) * (1 - u) + hh(i + 1, j) * u) * (1 - v) + (hh(i, j + 1) * (1 - u) + hh(i + 1, j + 1) * u) * v; }
export const fbm = (x, y, o = 4) => { let a = 0.5, s = 0; for (let i = 0; i < o; i++) { s += a * vnoise(x, y); x = x * 2.03 + 1.7; y = y * 2.03 + 9.2; a *= 0.5; } return s; };

export class Kit {
  constructor(R) {
    this.R = R; this.junk = []; this.dyn = []; this.T = { value: 0 }; this.tex = {};
    this.qs = new THREE.Scene(); this.qm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.qm.frustumCulled = false; this.qs.add(this.qm); this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.hf = R.capabilities.isWebGL2 && !!R.extensions.get('EXT_color_buffer_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
  }
  own(x) { this.junk.push(x); return x; }
  pass(mat, rt) { const R = this.R, t = R.getRenderTarget(), ac = R.autoClear; R.autoClear = true; this.qm.material = mat; R.setRenderTarget(rt); R.render(this.qs, this.qc); R.setRenderTarget(t); R.autoClear = ac; }
  fsq(body, u = {}) { return new THREE.ShaderMaterial({ uniforms: { T: this.T, ...u }, vertexShader: FSV, fragmentShader: 'varying vec2 vUv;uniform float T;' + FN + body + '\nvoid main(){gl_FragColor=px(vUv);}', depthTest: false, depthWrite: false, toneMapped: false }); }
  /* خامة تنرسم مرة وحدة: body فيه vec4 px(vec2 u) = لون (خطي) + ارتفاع. نرجّع اللون وخريطة البروز */
  surf(name, body, size = 512, bump = 3) {
    if (this.tex[name]) return this.tex[name]; const o = { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, anisotropy: 4 };
    const a = this.own(new THREE.WebGLRenderTarget(size, size, { ...o, colorSpace: THREE.SRGBColorSpace })), n = this.own(new THREE.WebGLRenderTarget(size, size, o)), m = this.fsq(body); this.pass(m, a);
    const q = this.fsq('uniform sampler2D tH;vec4 px(vec2 u){float e=1./' + size + '.;float l=texture2D(tH,u-vec2(e,0.)).a,r=texture2D(tH,u+vec2(e,0.)).a,d=texture2D(tH,u-vec2(0.,e)).a,t=texture2D(tH,u+vec2(0.,e)).a;return vec4(normalize(vec3((l-r)*' + bump.toFixed(2) + ',(d-t)*' + bump.toFixed(2) + ',1.))*.5+.5,1.);}', { tH: { value: a.texture } }); this.pass(q, n); m.dispose(); q.dispose();
    return (this.tex[name] = { map: a.texture, normalMap: n.texture });
  }
  /* سما كاملة حولك تنرسم مرة وحدة: body فيه vec4 sky(vec3 d) = لون + وين تبان النجوم */
  sky(body, w = 2048) { const rt = this.own(new THREE.WebGLRenderTarget(w, w / 2, { type: this.hf, wrapS: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false })), m = this.fsq(body + '\nvec4 px(vec2 u){return sky(dirOf(u));}'); this.pass(m, rt); m.dispose(); return rt.texture; }
  /* صورة تتحرك: تنرسم مرة بالفريم (مو مرتين للعينين)، والمشهد يقراها */
  live(body, w, h, every = 1, wrap = false) { const rt = this.own(new THREE.WebGLRenderTarget(w, h, { type: this.hf, wrapS: wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping, wrapT: wrap === 2 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false })); this.dyn.push({ rt, m: this.own(this.fsq(body)), every, n: 0 }); return rt.texture; }
  tick(t) { this.T.value = t; for (const d of this.dyn) if (d.n++ % d.every === 0) this.pass(d.m, d.rt); }
  /* مادة عادية (تتأثر بالضوء) */
  mat(o) { const { k = 1, bump = 1, surf, ...q } = o; const m = this.own(new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...(surf || {}), ...q })); if (surf) m.normalScale.set(bump, bump); m.userData.k = k; return m; }
  /* مادة برسمة خاصة */
  shade(vs, fs, u = {}, o = {}) { return this.own(new THREE.ShaderMaterial({ uniforms: { T: this.T, ...u }, vertexShader: vs, fragmentShader: 'uniform float T;' + FN + fs, ...o })); }
  /* قبة السما: الصورة الثابتة + نجوم حادة تلمع + طبقة تتحرك (شفق) */
  dome(S, tex, o = {}) {
    const m = this.shade('varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}', `varying vec3 vD;uniform sampler2D tS,tL;uniform float uS,uL;
float star(vec3 d,float n,float th){vec3 a=abs(d);float m=max(a.x,max(a.y,a.z));vec3 q=d/m;vec2 v;float f;if(m==a.x){v=q.yz;f=1.+step(0.,q.x);}else if(m==a.y){v=q.xz;f=3.+step(0.,q.y);}else{v=q.xy;f=5.+step(0.,q.z);}
vec2 g=v*n,i=floor(g);float r=h21(i+f*37.);if(r<th)return 0.;float b=(r-th)/(1.-th);vec2 c=.5+(h22(i+f*11.)-.5)*.6;float tw=.75+.25*sin(T*(.6+b*2.)+r*900.);return (1.-smoothstep(0.,n*(.0016+.0013*b*b),length(g-i-c)))*(.25+1.4*b*b*b)*tw;}
void main(){vec3 d=normalize(vD);vec4 s=texture2D(tS,eq(d));vec3 c=s.rgb;if(uS>0.&&s.a>.01){c+=(vec3(.85,.92,1.)*star(d,60.,.93)+vec3(1.,.9,.78)*star(d.zxy,34.,.965))*s.a*uS;}
if(uL>0.)c+=texture2D(tL,eq(d)).rgb*uL*s.a;gl_FragColor=vec4(c,1.);${OUT}}`, { tS: { value: tex }, tL: { value: o.live || tex }, uS: { value: o.stars ?? 1 }, uL: { value: o.live ? 1 : 0 } }, { side: THREE.BackSide, depthWrite: false });
    const d = new THREE.Mesh(this.own(new THREE.SphereGeometry(1, 48, 24)), m); d.frustumCulled = false; d.renderOrder = -10; S.add(d); return d;
  }
  /* ذرات: مطر، ثلج، شرار، دخان، فقاعات… المكان كله محسوب بكرت الشاشة. vs يعبّي P (المكان) و Z (الحجم) و A (الشفافية) و C (اللون) و D (اتجاه السحبة) */
  motes(S, n, vs, fs, o = {}) {
    const g = this.own(new THREE.InstancedBufferGeometry()), r = rng(o.seed || 7), a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = r();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    const m = this.shade(`attribute vec4 aS;varying vec2 q;varying vec4 vC;varying float vR;uniform float T;${FN}${o.d || ''}
void main(){vec3 P=vec3(0.),C=vec3(1.),D=vec3(0.);float Z=.02,A=1.,W=1.;${vs}
q=position.xy;vR=aS.w;vec4 w=modelMatrix*vec4(P,1.);vec3 e=cameraPosition-w.xyz;float L=length(D);
if(L>0.){vec3 r=normalize(cross(D,e));w.xyz+=r*q.x*Z+D*q.y;gl_Position=projectionMatrix*viewMatrix*w;}
else{vec4 v=viewMatrix*w;v.xy+=q*Z*vec2(W,1.);gl_Position=projectionMatrix*v;}
A*=smoothstep(.12,.5,length(e));vC=vec4(C,A);if(A<=.002)gl_Position=vec4(2.,2.,2.,1.);}`,
    'varying vec2 q;varying vec4 vC;varying float vR;void main(){float a=0.;vec3 c=vC.rgb;' + (fs || 'a=1.-smoothstep(.0,1.,length(q));a*=a;') + 'gl_FragColor=vec4(c,a*vC.a);' + OUT + '}', o.u || {}, { transparent: true, depthWrite: false, blending: o.add ? ADD : THREE.NormalBlending, side: THREE.DoubleSide });
    const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.renderOrder = o.order ?? 5; S.add(x); return x;
  }
  /* هالة ضوء ناعمة تواجهك دايم */
  halo(S, p, size, color, a = 1) { const m = this.shade('varying vec2 q;uniform float Z;void main(){q=position.xy*2.;vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);v.xy+=position.xy*Z;gl_Position=projectionMatrix*v;}', 'varying vec2 q;uniform vec3 C;uniform float A;void main(){float r=length(q),a=max(0.,1.-r);a=a*a*(.35+.65*a*a);gl_FragColor=vec4(C*a*A,1.);' + OUT + '}', { C: { value: new THREE.Color(color) }, A: { value: a }, Z: { value: size } }, { transparent: true, depthWrite: false, blending: ADD }); const x = new THREE.Mesh(this.quad(), m); x.position.copy(p); x.frustumCulled = false; x.renderOrder = 6; S.add(x); return x; }
  quad() { return this._qd || (this._qd = this.own(new THREE.PlaneGeometry(1, 1))); }
  dispose() { for (const x of this.junk) x.dispose(); this.junk = []; this.dyn = []; this.tex = {}; this.qm.geometry.dispose(); this._qd = null; }
}

/* بنّاء: نجمع كل القطع الثابتة من نفس المادة بقطعة وحدة (رسمة وحدة)، والخامة بمقاسها الحقيقي (بالمتر) */
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new V3(), _s = new V3(), _c = new THREE.Color();
export class Build {
  constructor(kit) { this.kit = kit; this.b = new Map(); this.r = rng(11); }
  /* uv: 'w' = خامة بالمتر من مكان القطعة، 'o' = إحداثيات القطعة نفسها */
  add(geo, mat, p = [0, 0, 0], r = [0, 0, 0], s = 1, o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); if (!geo.userData.keep) geo.dispose();
    _p.set(...p); _q.setFromEuler(_e.set(...r)); if (typeof s === 'number') _s.setScalar(s); else _s.set(...s); const N0 = g.attributes.normal, P0 = g.attributes.position, n = P0.count, uv = new Float32Array(n * 2), k = mat.userData.k || 1, u0 = g.attributes.uv, off = o.off ?? this.r() * 7;
    if (o.uv === 'o' && u0) { const K = o.k || [1, 1]; for (let i = 0; i < n; i++) { uv[i * 2] = u0.getX(i) * K[0]; uv[i * 2 + 1] = u0.getY(i) * K[1]; } }
    else for (let i = 0; i < n; i++) { const nx = Math.abs(N0.getX(i)), ny = Math.abs(N0.getY(i)), nz = Math.abs(N0.getZ(i)), x = P0.getX(i) * _s.x, y = P0.getY(i) * _s.y, z = P0.getZ(i) * _s.z; let a, b; if (ny > nx && ny > nz) { a = x; b = z; } else if (nx > nz) { a = z; b = y; } else { a = x; b = y; } if (o.rot) { const t = a; a = b; b = t; } uv[i * 2] = a / k + off; uv[i * 2 + 1] = b / k + off * 0.37; }
    const c = new Float32Array(n * 3), col = g.attributes.color; _c.set(o.c ?? 0xffffff); for (let i = 0; i < n; i++) { c[i * 3] = _c.r * (col ? col.getX(i) : 1); c[i * 3 + 1] = _c.g * (col ? col.getY(i) : 1); c[i * 3 + 2] = _c.b * (col ? col.getZ(i) : 1); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', g.attributes.position); G.setAttribute('normal', g.attributes.normal); G.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); G.setAttribute('color', new THREE.BufferAttribute(c, 3)); G.applyMatrix4(_m.compose(_p, _q, _s));
    if (!this.b.has(mat)) this.b.set(mat, []); this.b.get(mat).push(G); return this;
  }
  box(w, h, d, mat, x, y, z, o = {}) { return this.add(new THREE.BoxGeometry(w, h, d), mat, [x, y, z], o.r || [0, 0, 0], 1, o); }
  /* صندوق بحواف ناعمة (وسادة، كنب) */
  soft(w, h, d, r, mat, x, y, z, o = {}) { return this.add(softBox(w, h, d, r), mat, [x, y, z], o.r || [0, 0, 0], 1, o); }
  cyl(r1, r2, h, mat, x, y, z, o = {}) { return this.add(new THREE.CylinderGeometry(r1, r2, h, o.n || 20, o.hn || 1, !!o.open), mat, [x, y, z], o.r || [0, 0, 0], 1, o); }
  lathe(pts, mat, x, y, z, o = {}) { return this.add(new THREE.LatheGeometry(pts.map((q) => new THREE.Vector2(q[0], q[1])), o.n || 28), mat, [x, y, z], o.r || [0, 0, 0], o.s || 1, o); }
  done(S, o = {}) { for (const [m, L] of this.b) { const g = this.kit.own(mergeGeometries(L, false)); for (const x of L) x.dispose(); m.vertexColors = true; const x = new THREE.Mesh(g, m); x.castShadow = !m.userData.noCast; x.receiveShadow = true; x.matrixAutoUpdate = false; S.add(x); } this.b.clear(); return S; }
}
export function softBox(w, h, d, r, n1 = 8, n2 = 6) {
  const g = new THREE.BoxGeometry(w, h, d, n1, n2, n1), p = g.attributes.position, v = new V3(), c = new V3(), n = g.attributes.normal; r = Math.min(r, w / 2, h / 2, d / 2);
  /* نوزّع النقاط قريب من الحواف عشان التدوير يطلع ناعم */
  const wp = (t, L) => { const a = Math.abs(t) / (L / 2), k = L / 2 - r; return Math.sign(t) * (a < 0.5 ? a * 2 * k : k + r * (1 - Math.cos((a - 0.5) * Math.PI))); };
  for (let i = 0; i < p.count; i++) { v.set(wp(p.getX(i), w), wp(p.getY(i), h), wp(p.getZ(i), d)); c.set(Math.max(-w / 2 + r, Math.min(w / 2 - r, v.x)), Math.max(-h / 2 + r, Math.min(h / 2 - r, v.y)), Math.max(-d / 2 + r, Math.min(d / 2 - r, v.z))); const q = v.clone().sub(c); if (q.lengthSq() > 1e-10) { q.normalize(); v.copy(c).addScaledVector(q, r); n.setXYZ(i, q.x, q.y, q.z); } p.setXYZ(i, v.x, v.y, v.z); }
  return g;
}

/* ===== خامات ===== */
export const wood = (k, dark = 0) => k.surf('wood' + dark, `vec4 px(vec2 u){float n=5.,r=floor(u.y*n),f=fract(u.y*n),o=h11(r*7.31+${dark.toFixed(1)});vec2 g=vec2(fract(u.x+o),u.y);
float w=pf(g,vec2(3.,30.)),w2=pf(g+.37,vec2(6.,120.)),rg=.5+.5*sin((w*9.+g.y*60.)*2.);float s=w*.55+w2*.25+rg*.2;vec3 a=${dark ? 'vec3(.045,.022,.011),b=vec3(.17,.085,.04)' : 'vec3(.13,.06,.026),b=vec3(.40,.22,.105)'};
vec3 c=mix(a,b,s)*(.75+.5*o);float e=smoothstep(0.,.035,f)*smoothstep(0.,.035,1.-f);float j=smoothstep(0.,.004,abs(fract(u.x+o*.5)-.5));e*=mix(.4,1.,j);return vec4(c*mix(.25,1.,e),.6*e+.12*w2+.08*rg);}`, 1024, 3.2);
export const stone = (k) => k.surf('stone', `vec4 px(vec2 u){vec2 K=vec2(4.,6.);vec2 w=vec2(pf(u,vec2(6.)),pf(u+.5,vec2(6.)))-.5;vec3 c=cell(u*K+w*.35,K);float e=smoothstep(.03,.16,c.y);float n=pf(u,vec2(12.)),m=pf(u,vec2(40.));vec3 a=mix(vec3(.13,.115,.10),vec3(.32,.285,.25),c.z)*(.55+.9*n);a=mix(a,a*vec3(1.1,.95,.8),h11(c.z*9.));return vec4(mix(vec3(.05,.045,.04),a,e),e*.7+n*.35*e+m*.12);}`, 1024, 5);
export const brick = (k, c = 'vec3(.30,.105,.06)') => k.surf('brick' + c, `vec4 px(vec2 u){vec2 K=vec2(4.,12.);vec2 p=u*K;float r=floor(p.y);p.x+=.5*mod(r,2.);vec2 i=vec2(mod(floor(p.x),K.x),r),f=fract(p);float n=pf(u,vec2(16.)),m=pf(u,vec2(60.));vec2 d=min(f,1.-f)*vec2(1.,.38);float e=smoothstep(.012,.05,min(d.x,d.y)+(.5-n)*.03);vec3 b=${c}*(.55+.7*h21(i))*(.6+.8*n);return vec4(mix(vec3(.10,.09,.08)*(.6+.6*m),b,e),e*.75+n*.2+m*.15);}`, 1024, 4.5);
export const cloth = (k) => k.surf('cloth', 'vec4 px(vec2 u){vec2 p=u*96.;float a=.5+.5*sin(p.x*6.2831853),b=.5+.5*sin(p.y*6.2831853);float c=mod(floor(p.x)+floor(p.y),2.);float h=mix(a,b,c);float n=pf(u,vec2(8.));return vec4(vec3(.62+.25*h+.2*(n-.5)),h*.5+n*.3);}', 512, 1.4);
export const plaster = (k) => k.surf('plaster', 'vec4 px(vec2 u){float n=pf(u,vec2(6.)),m=pf(u+.3,vec2(40.));return vec4(vec3(.55+.25*n+.08*m),n*.5+m*.35);}', 512, 1.6);
export const bark = (k) => k.surf('bark', 'vec4 px(vec2 u){vec2 g=vec2(u.x+.04*sin(u.y*12.566)+.05*(pf(u,vec2(4.))-.5),u.y);float r=pf(g,vec2(22.,4.)),m=pf(g,vec2(60.,20.));float h=smoothstep(.32,.62,r);vec3 c=mix(vec3(.018,.014,.010),vec3(.115,.085,.06),h*.75+m*.35);return vec4(c,h*.8+m*.3);}', 512, 5);
export const ground = (k, a, b, f = 5) => k.surf('gr' + a + b, `vec4 px(vec2 u){float n=pf(u,vec2(${f.toFixed(1)})),m=pf(u+.4,vec2(48.)),g=pn(u*180.,vec2(180.));return vec4(mix(${a},${b},clamp(n*.9+m*.4-.1,0.,1.))*(.86+.28*g),n*.5+m*.35+g*.06);}`, 1024, 4);
/* موج صغير يتكرر (للماء) */
export const ripples = (k) => k.surf('rip', 'vec4 px(vec2 u){float a=pf(u,vec2(5.)),b=pf(u+vec2(a*.12,.3),vec2(9.,7.)),c=pf(u.yx+.2,vec2(18.));return vec4(vec3(.5),abs(a-.48)*-.9+b*.55+c*.3);}', 512, 7);
/* سجادة سدو: خطوط ومثلثات ومعيّنات بألوان الصوف (من تصميمنا) */
export const sadu = (k) => k.surf('sadu', `float tri(float x){return abs(fract(x)-.5)*2.;}
vec4 px(vec2 u){vec3 R=vec3(.33,.035,.03),K=vec3(.022,.016,.015),W=vec3(.62,.52,.38),O=vec3(.55,.19,.035);float y=u.y*7.,b=floor(y),f=fract(y),x=u.x;vec3 c=R;float m=mod(b,7.);
if(m==0.||m==6.){c=mix(K,W,step(tri(x*12.),f));}else if(m==1.||m==5.){float d=abs(f-.5)*2.+tri(x*6.)*1.;c=d<.55?W:d<.85?K:d<1.15?O:R;}else if(m==2.||m==4.){c=f<.2||f>.8?K:(mod(floor(x*36.),2.)<1.?W:R);}else{float d=abs(f-.5)*1.6+tri(x*4.)*1.1;c=d<.35?O:d<.6?K:d<.85?W:d<1.05?K:R;if(tri(x*4.)>.86&&abs(f-.5)<.12)c=W;}
float s=smoothstep(.0,.03,f)*smoothstep(.0,.03,1.-f);c=mix(K,c,s);float t=pf(u,vec2(8.,160.)),n=pf(u,vec2(30.));c*=.72+.3*n+.3*t;return vec4(c,.5*t+.4*n);}`, 1024, 1.6);

/* ===== نار =====
   اللهب نفسه ينرسم مرة وحدة بالفريم على صورة صغيرة، وثلاث طبقات بعمق مختلف تعطيه حجم حقيقي قدّام عيونك */
const flameTex = (k) => k._fl || (k._fl = k.live('vec4 px(vec2 u){float s=step(.5,u.x);vec2 q=vec2((fract(u.x*2.)-.5)*1.15,u.y*1.05-.05);float f=flame(q,T,2.+s*5.)*smoothstep(.0,.06,fract(u.x*2.))*smoothstep(.0,.06,1.-fract(u.x*2.))*(1.-smoothstep(.8,1.,u.y));return vec4(f,sparks(q,T,.3),0.,1.);}', 512, 256));
export function fire(k, S, p, s = 1, o = {}) {
  const tex = flameTex(k), F = { value: 1 }, G = new THREE.Group(); G.position.copy(p); S.add(G);
  for (const [sd, z, w, h, dx, g] of [[0, 0.1, 0.8, 0.85, -0.05, 0.8], [1, 0.02, 1.1, 1.1, 0.02, 1], [0, -0.12, 0.95, 0.95, 0.1, 0.8]]) {
    const m = k.shade('uniform vec3 uO;uniform vec2 uZ;varying vec2 vUv;void main(){vUv=uv;vec3 c=(modelMatrix*vec4(uO.x,0.,0.,1.)).xyz;vec3 e=cameraPosition-c;e.y=0.;e=normalize(e);vec3 r=vec3(e.z,0.,-e.x);vec3 w=c+r*position.x*uZ.x+vec3(0.,1.,0.)*(position.y+.5)*uZ.y+e*uO.y;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
      'uniform sampler2D tF;uniform float uX,uG;varying vec2 vUv;void main(){vec2 t=texture2D(tF,vec2(clamp(vUv.x,.01,.99)*.5+uX,vUv.y)).rg;vec3 c=heat(t.r*1.15)*uG+vec3(1.,.55,.2)*t.g*.5;gl_FragColor=vec4(c,1.);' + OUT + '}', { tF: { value: tex }, uX: { value: sd * 0.5 }, uG: { value: g * (o.gain || 1) }, uO: { value: new V3(dx * s, z * s, 0) }, uZ: { value: new THREE.Vector2(w * s, h * s) } }, { transparent: true, depthWrite: false, blending: ADD, side: THREE.DoubleSide });
    const x = new THREE.Mesh(k.quad(), m); x.frustumCulled = false; x.renderOrder = 4; G.add(x);
  }
  const L = new THREE.PointLight(o.color || 0xffa050, o.power || 14, o.dist || 14, 1.8); L.position.copy(p).add(o.lift || new V3(0, 0.45 * s, 0)); S.add(L);
  if (o.shadow !== false) { L.castShadow = true; L.shadow.mapSize.set(512, 512); L.shadow.camera.near = 0.12; L.shadow.camera.far = L.distance || 14; L.shadow.bias = -0.004; L.shadow.normalBias = 0.03; L.shadow.radius = 5; L.shadow.autoUpdate = false; L.shadow.needsUpdate = true; }
  const hl = k.halo(S, p.clone().add(new V3(0, 0.3 * s, 0)), 2.6 * s, 0xff6a20, 0.22), pw = L.intensity;
  k.motes(S, o.sparks ?? 26, `float d=1.6+2.6*aS.y,l=fract(T/d+aS.x);P=vec3(${p.x.toFixed(3)},${(p.y + 0.12 * s).toFixed(3)},${p.z.toFixed(3)});P.x+=(aS.z-.5)*${(0.5 * s).toFixed(3)}+sin(T*1.7+aS.w*30.)*.09*l;P.z+=(aS.w-.5)*${(0.3 * s).toFixed(3)}+cos(T*1.3+aS.x*30.)*.07*l;P.y+=l*${((o.rise || 1.1) * s).toFixed(3)};Z=${(0.0045 * Math.sqrt(s)).toFixed(4)}*(.6+.8*aS.y);A=smoothstep(0.,.08,l)*(1.-smoothstep(.45,1.,l));C=mix(vec3(2.6,1.3,.4),vec3(1.6,.3,.05),l);`, 'a=1.-smoothstep(.2,1.,length(q));', { add: true, seed: 5 });
  let boost = 0; const f = { L, G, stir() { boost = 1; }, tick(t, dt) { boost = Math.max(0, boost - dt * 0.22); const a = 0.86 + 0.08 * Math.sin(t * 7.3) + 0.05 * Math.sin(t * 13.1 + 1) + 0.1 * (vnoise(t * 4, 1) - 0.5) + boost * 0.35; F.value = a; L.intensity = pw * a; hl.material.uniforms.A.value = 0.22 * a; G.scale.setScalar(1 + boost * 0.18); f.em && (f.em.value = a); } };
  return f;
}
/* حطب متفحّم والجمر يتنفّس من شقوقه */
export function logs(k, B, p, s, em) {
  const sf = bark(k), m = k.mat({ surf: sf, color: 0x4a403a, k: 0.5, bump: 1.4 }); m.userData.noCast = true;
  m.onBeforeCompile = (h) => { h.uniforms.uEm = em; h.uniforms.uT = k.T; h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=position;'); h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;uniform float uEm,uT;' + FN).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat eb=n3(vWp*vec3(26.,34.,26.));float ek=smoothstep(.54,.84,eb+.22*n3(vWp*70.)-.08+.06*sin(uT*1.3+vWp.x*20.));totalEmissiveRadiance+=vec3(1.9,.36,.05)*ek*ek*uEm*.8;'); };
  m.customProgramCacheKey = () => 'rq-log';
  const G = (x, y, z, l, r, ry, rz) => B.cyl(r, r * 1.08, l, m, p.x + x * s, p.y + y * s, p.z + z * s, { r: [0, ry, Math.PI / 2 + rz], n: 12, uv: 'o', k: [2, 2] });
  G(0, 0.07, -0.13, 0.86 * s, 0.07 * s, 0.1, 0.02); G(0.03, 0.07, 0.13, 0.8 * s, 0.065 * s, -0.12, -0.03); G(-0.05, 0.19, 0, 0.74 * s, 0.06 * s, 0.5, 0.12); G(0.08, 0.2, 0.02, 0.62 * s, 0.05 * s, -0.7, -0.16);
}
/* لهب شمعة */
export function candle(k, S, p, s = 1, ph = 0) {
  const m = k.shade('varying vec2 q;uniform float Z;void main(){q=position.xy*2.;vec3 c=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;vec3 e=cameraPosition-c;e.y=0.;e=normalize(e);vec3 r=vec3(e.z,0.,-e.x);gl_Position=projectionMatrix*viewMatrix*vec4(c+r*position.x*Z+vec3(0.,1.,0.)*(position.y+.38)*Z*1.5,1.);}',
    'varying vec2 q;uniform float uP,uK;void main(){float t=T+uP*17.;float y=q.y*.5+.5;float sw=(vn(vec2(t*1.4,uP*9.))-.5)*.5+(vn(vec2(t*4.,3.))-.5)*.16;float x=q.x-sw*y*y*.7;float h=.86+.1*vn(vec2(t*3.,8.));float yy=y/h;float w=.34*sqrt(max(yy,0.))*pow(max(1.-yy,0.),.75)*2.;float d=abs(x)/max(w,.001);float b=(1.-smoothstep(.55,1.,d))*step(yy,1.);float core=(1.-smoothstep(.0,.75,d))*smoothstep(.08,.35,yy);vec3 c=mix(vec3(1.5,.55,.10),vec3(2.4,1.75,.85),core)*b*smoothstep(.02,.3,yy);c+=vec3(.05,.12,.6)*b*(1.-smoothstep(.0,.28,yy));gl_FragColor=vec4(c*uK,1.);' + OUT + '}', { uP: { value: ph }, uK: { value: 1 }, Z: { value: 0.045 * s } }, { transparent: true, depthWrite: false, blending: ADD, side: THREE.DoubleSide });
  const x = new THREE.Mesh(k.quad(), m); x.position.copy(p); x.frustumCulled = false; x.renderOrder = 6; S.add(x); const h = k.halo(S, p.clone().add(new V3(0, 0.025 * s, 0)), 0.4 * s, 0xffac58, 0.26);
  let on = 1, kk = 1; return { p, toggle() { on = on ? 0 : 1; }, get on() { return on; }, get k() { return kk; }, tick(t, dt) { kk += (on - kk) * (1 - Math.exp(-6 * dt)); const f = 0.9 + 0.1 * vnoise(t * 5, ph * 9) + 0.05 * Math.sin(t * 9 + ph * 5); m.uniforms.uK.value = kk; h.material.uniforms.A.value = 0.26 * f * kk; x.visible = h.visible = kk > 0.02; return f * kk; } };
}
/* ===== ماء: يعكس السما نفسها + لمعة القمر ===== */
export function water(k, S, sky, o = {}) {
  const n = ripples(k).normalMap, g = k.own(new THREE.RingGeometry(o.in || 0.01, 1, 96, 40)), P = g.attributes.position; g.rotateX(-Math.PI / 2);
  for (let i = 0; i < P.count; i++) { const r = Math.hypot(P.getX(i), P.getZ(i)), q = Math.pow(r, 3) * (o.r || 260) / Math.max(r, 1e-4); P.setXYZ(i, P.getX(i) * q, 0, P.getZ(i) * q); }
  const W = o.wave || 0, m = k.shade(`uniform float T;varying vec3 vP;varying float vH;void main(){vec3 p=position;float r=length(p.xz),a=${W.toFixed(3)}*smoothstep(${(o.calm || 2).toFixed(1)},${((o.calm || 2) + 14).toFixed(1)},r)*(1.-smoothstep(60.,140.,r));float h=sin(dot(p.xz,vec2(.8,.6))*.42+T*.7)*.5+sin(dot(p.xz,vec2(-.55,.83))*.66+T*.95)*.3+sin(dot(p.xz,vec2(.15,1.))*1.2+T*1.3)*.2;p.y+=h*a;vH=h*a;vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    `varying vec3 vP;varying float vH;uniform sampler2D tS,tN,tL;uniform vec3 uM,uMC,uDeep;uniform float uL,uR,uHz;uniform vec3 uFg;
void main(){vec3 e=vP-cameraPosition;float d=length(e);vec3 v=e/d;vec2 x=vP.xz;vec2 a=texture2D(tN,x*.055+vec2(T*.010,T*.006)).xy+texture2D(tN,x*.13+vec2(-T*.016,T*.012)).xy-1.;vec2 b=texture2D(tN,x*.43+vec2(T*.03,-T*.026)).xy-.5;
vec2 s=(a*.8+b*exp(-d*.06))*uR;s*=mix(1.,.30,smoothstep(8.,120.,d));${o.rain ? 'for(int L=0;L<2;L++){float fl=float(L);vec2 g=x*(1.5+fl*1.1)+fl*5.3,i=floor(g);float r=h21(i+fl*9.),tt=T*(.6+.4*r)+r*7.,ph=fract(tt);vec2 c=.5+(h22(i+floor(tt)*3.7)-.5)*.35;vec2 q=g-i-c;float l=length(q);float w=(1.-smoothstep(0.,.045,abs(l-ph*.34)))*(1.-ph)*(1.-smoothstep(4.,18.,d));s+=q/max(l,.01)*w*.75;}' : ''}vec3 n=normalize(vec3(s.x,1.,s.y));vec3 r=reflect(v,n);r.y=abs(r.y)+.012;r=normalize(r);float fr=.03+.97*pow(1.-max(dot(n,-v),0.),5.);
vec3 k=texture2D(tS,eq(r)).rgb;if(uL>0.)k+=texture2D(tL,eq(r)).rgb*uL*texture2D(tS,eq(r)).a;vec3 c=uDeep+k*fr;
float mu=max(dot(r,uM),0.);c+=uMC*(pow(mu,1400.)*26.+pow(mu,160.)*1.1+pow(mu,24.)*.05)*(.25+.75*fr+.2);c+=uMC*.02*max(vH*4.,0.);
c=mix(c,uFg,smoothstep(uHz*.35,uHz,d)*.85);gl_FragColor=vec4(c,1.);${OUT}}`, { tS: { value: sky }, tL: { value: o.live || sky }, uL: { value: o.live ? 1 : 0 }, tN: { value: n }, uM: { value: (o.moon || new V3(0, 1, 0)).clone().normalize() }, uMC: { value: new THREE.Color(o.moonC || 0) }, uDeep: { value: new THREE.Color(o.deep || 0x01060b) }, uR: { value: o.rough ?? 0.5 }, uHz: { value: o.r || 260 }, uFg: { value: new THREE.Color(o.fog || 0x05080f) } });
  const w = new THREE.Mesh(g, m); w.position.y = o.y || 0; w.frustumCulled = false; S.add(w); return w;
}
/* أرض مفتوحة: h(x,z) ترجّع الارتفاع، والتفاصيل كثيفة عندك وخفيفة بعيد */
export function terrain(k, S, mat, h, R = 90, o = {}) {
  const g = new THREE.RingGeometry(0.001, 1, o.a || 112, o.n || 64), P = g.attributes.position, U = g.attributes.uv, C = new Float32Array(P.count * 3); g.rotateX(-Math.PI / 2);
  for (let i = 0; i < P.count; i++) { const x0 = P.getX(i), z0 = P.getZ(i), r = Math.hypot(x0, z0), q = Math.pow(r, 2.4) * R / Math.max(r, 1e-4), x = x0 * q, z = z0 * q; P.setXYZ(i, x, h(x, z), z); U.setXY(i, x / (mat.userData.k || 2), z / (mat.userData.k || 2)); const c = o.tint ? o.tint(x, z) : 1; C[i * 3] = C[i * 3 + 1] = C[i * 3 + 2] = c; }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); mat.vertexColors = true; g.computeVertexNormals(); const m = new THREE.Mesh(k.own(g), mat); m.receiveShadow = true; m.matrixAutoUpdate = false; S.add(m); return m;
}
/* شجرة صنوبر: طبقات أغصان مسنّنة متدلّية، والثلج فوقها لو تبي. uv.x = قرب الطرف (المادة تقطّع الأطراف مثل الإبر) */
export function pine(seed, snow = 0, o = {}) {
  const r = rng(seed), L = [], N = o.n || 13, H = o.h || 6, seg = o.seg || 22, c1 = new THREE.Color(o.c1 || 0x050d0a), c2 = new THREE.Color(o.c2 || 0x20402e), sn = new THREE.Color(0xd4e0f4), col = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const f = i / (N - 1), rad = (1 - f * 0.9) * H * (o.w || 0.215) * (0.85 + r() * 0.3), h = H * 0.15 * (1 - f * 0.4), y = H * ((o.b || 0.13) + f * (0.93 - (o.b || 0.13))), P = [], C = [], U = [], ro = r() * 6, tip = [];
    for (let j = 0; j < seg; j++) { const a = ro + (j + (r() - 0.5) * 0.5) / seg * Math.PI * 2, q = rad * (j % 2 ? 0.66 + r() * 0.1 : 0.92 + r() * 0.22); tip.push([Math.cos(a) * q, y - h * (0.55 + (j % 2 ? 0 : 0.28) + r() * 0.12), Math.sin(a) * q, j % 2 ? 0 : 1]); }
    const put = (x, yy, z, t, k) => { P.push(x, yy, z); col.copy(c1).lerp(c2, t * (0.35 + 0.65 * k)); if (snow) col.lerp(sn, Math.min(1, snow * (t < 0.4 ? 0.9 : 0.35 + 0.75 * k))); C.push(col.r, col.g, col.b); U.push(t, k); };
    for (let j = 0; j < seg; j++) { const a = tip[j], b = tip[(j + 1) % seg]; put(0, y + h * 0.5, 0, 0, 0.5); put(b[0], b[1], b[2], 1, b[3]); put(a[0], a[1], a[2], 1, a[3]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals();
    /* ضوء ناعم: نميّل الاتجاه لبرّا ولفوق */
    const n = g.attributes.normal, p = g.attributes.position, v = new V3(); for (let j = 0; j < n.count; j++) { v.set(p.getX(j), rad * 0.9, p.getZ(j)).normalize().lerp(_p.fromBufferAttribute(n, j), 0.35).normalize(); n.setXYZ(j, v.x, v.y, v.z); } L.push(g);
  }
  { const g = new THREE.CylinderGeometry(H * 0.012, H * 0.026, H * ((o.b || 0.13) + 0.32), 7, 1, true).toNonIndexed(), n = g.attributes.position.count, C = new Float32Array(n * 3).fill(0.022), U = g.attributes.uv; g.translate(0, H * ((o.b || 0.13) + 0.27) / 2, 0); for (let j = 0; j < n; j++) U.setXY(j, 0, 0); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); L.push(g); }
  const G = mergeGeometries(L, false); for (const x of L) x.dispose(); return G;
}
export function needles(k) {
  const m = k.own(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  m.onBeforeCompile = (h) => { h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLp;varying vec2 vTk;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLp=position;vTk=uv;'); h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLp;varying vec2 vTk;' + FN).replace('#include <color_fragment>', '#include <color_fragment>\nfloat na=atan(vLp.z,vLp.x);float nn=vn(vec2(na*34.,vLp.y*5.+vTk.x*3.));if(vTk.x>.62+.42*nn)discard;diffuseColor.rgb*=(.45+.95*nn)*(.55+.55*vTk.x);'); };
  m.customProgramCacheKey = () => 'rq-pine'; return m;
}
export function many(k, S, geo, mat, list, o = {}) { const m = new THREE.InstancedMesh(k.own(geo), mat, list.length), q = new THREE.Object3D(); list.forEach((t, i) => { q.position.set(t[0], t[1], t[2]); q.rotation.set(t[5] || 0, t[4] || 0, t[6] || 0); if (Array.isArray(t[3])) q.scale.set(...t[3]); else q.scale.setScalar(t[3] ?? 1); q.updateMatrix(); m.setMatrixAt(i, q.matrix); if (t[7] != null) m.setColorAt(i, _c.set(t[7])); }); m.frustumCulled = false; m.castShadow = !!o.cast; m.receiveShadow = !!o.recv; m.matrixAutoUpdate = false; S.add(m); return m; }
