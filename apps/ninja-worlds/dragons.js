/* 🐉 «عرش التنانين» (w18): جزر بازلت أسود وبلّور كهرماني معلّقة فوق بحر غيم وقت الغروب.
   القصة (docs/ninja-worlds/STORY.md): لما انكسر «المدار» بلع «الحارس الأخير» أكبر شظية عشان يحميها، وصار يحرس البوابة بين العوالم.
   البطل يطلع له: جسر سلاسل ينهار، صخور تتحرك فوق الفراغ، ريح تدفّ، أعمدة بازلت تنزل تحتك، و«تنانين الرماد» تحرس العشّ.
   فوق العرش: الحارس يدور بالسما ويرسم خط نار (تحذير ١٫٣ث قبل النار)، يرمي حمم (دوائر ١٫٤ث)، وينزل على عشّه = فرصتك تضربه.
   لما تغلبه ما يموت: ينزّل راسه ويعطيك الشظايا ويفتح البوابة (يثق فيك).
   الصوت: ريح عالية (amb 'wind') + زئير التنين (موجة منشار نازلة) كـ«بصمة» العالم، وصفير قبل هبّة الريح.
   كل شي بالثواني (dt) والمتر. الأرقام بجدول game-speed-time. */
import * as THREE from 'three';
import { mat, glowSprite } from './fx.js';
import { makeDragonKind, spawnDragon, makeFire, noiseTex, KINDS, FOOT_H } from './dragon-rig.js';

const V = THREE.Vector3;
const own = (m) => { m.userData.own = true; return m; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const kf = (k, dt) => 1 - Math.pow(1 - k, dt * 60);
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const rnd = (() => { let s = 1801; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
const _v = new V(), _w = new V(), _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new V(), _e = new THREE.Euler(), _c = new THREE.Color();

/* الأرقام (م، م/ث، ثانية) */
export const DRAGON = {
  warn: 1.3, warnAssist: 1.8, passSpeed: 15, passSpeed3: 17, circleSpeed: 13, fireHalfW: 1.6, fireTail: 14, lineLen: 38,
  rainWarn: 1.4, rainR: 1.9, sweepR: 7.5, coneLen: 15, coneHalf: 0.45, landR: 5, groundT: 9, hp: 24,
  gustWarn: 1.2, gustT: 1.6, gustPush: 4.2,
};

/* ---------- نقش البازلت: أعمدة سداسية + شقوق كهرمان تضوي ---------- */
let TEX = null;
function basaltTex() {
  if (TEX) return TEX;
  const S = 512, mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
  const cm = mk(), ce = mk(), g = cm.getContext('2d'), ge = ce.getContext('2d');
  g.fillStyle = '#141013'; g.fillRect(0, 0, S, S); ge.fillStyle = '#000'; ge.fillRect(0, 0, S, S);
  const NC = 8, NR = 7, dx = S / NC, dy = S / NR, R = dx / 1.5 * 1.02;
  const hexPath = (ctx, x, y, r) => { ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * (dy / (R * Math.sqrt(3)))); } ctx.closePath(); };
  let k = 7;
  const rr = () => { k = (k * 16807) % 2147483647; return k / 2147483647; };
  for (let i = -1; i <= NC; i++) for (let j = -1; j <= NR; j++) {
    const x = i * dx, y = j * dy + ((i & 1) ? dy / 2 : 0), h = 0.12 + rr() * 0.1, tint = rr();
    for (const ox of [0, S, -S]) for (const oy of [0, S, -S]) {
      const X = x + ox, Y = y + oy; if (X < -R || X > S + R || Y < -R || Y > S + R) continue;
      hexPath(g, X, Y, R * 0.93); const gr = g.createRadialGradient(X - R * 0.3, Y - R * 0.3, 2, X, Y, R);
      const l = Math.round(h * 255), c0 = `rgb(${l + 18 + tint * 10},${l + 10},${l + 14 + tint * 8})`, c1 = `rgb(${l - 6},${l - 10},${l - 6})`;
      gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.fill();
      g.strokeStyle = 'rgba(255,220,200,0.07)'; g.lineWidth = 2; hexPath(g, X, Y, R * 0.8); g.stroke();
    }
  }
  /* بقع ونقاط صغيرة (ملمس الصخر) */
  for (let n = 0; n < 2600; n++) { const v = rr(); g.fillStyle = v > 0.5 ? 'rgba(255,240,230,0.05)' : 'rgba(0,0,0,0.18)'; g.fillRect(rr() * S, rr() * S, 1 + rr() * 2, 1 + rr() * 2); }
  /* شقوق كهرمان تضوي بين بعض الأعمدة */
  ge.shadowColor = '#ff7a1a'; ge.shadowBlur = 10; ge.lineCap = 'round';
  for (let i = -1; i <= NC; i++) for (let j = -1; j <= NR; j++) {
    if (rr() > 0.17) continue; const x = i * dx, y = j * dy + ((i & 1) ? dy / 2 : 0), a0 = Math.floor(rr() * 6), len = 1 + Math.floor(rr() * 2);
    for (const ox of [0, S, -S]) for (const oy of [0, S, -S]) {
      ge.strokeStyle = rr() > 0.5 ? '#ff8a2a' : '#ffb24a'; ge.lineWidth = 1.5 + rr() * 1.8; ge.beginPath();
      for (let s = 0; s <= len; s++) { const a = ((a0 + s) / 6) * Math.PI * 2; const X = x + ox + Math.cos(a) * R * 0.97, Y = y + oy + Math.sin(a) * R * 0.97 * (dy / (R * Math.sqrt(3))); s ? ge.lineTo(X, Y) : ge.moveTo(X, Y); }
      ge.stroke();
    }
  }
  const T = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return (TEX = { map: T(cm, true), emi: T(ce, true) });
}

/* ---------- الشيدرات ---------- */
const NOISE = 'float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+vec2(1.,1.)),f.x),f.y);}';
function cloudSeaMat(sunDir, fogC) {
  return own(new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, sunD: { value: sunDir.clone() }, fogC: { value: new THREE.Color(fogC) }, camP: { value: new V() }, nt: { value: noiseTex() },
      cA: { value: new THREE.Color(0xffd6bf) }, cB: { value: new THREE.Color(0x5e4272) }, cC: { value: new THREE.Color(0xffa860) } },
    vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: 'uniform float t;uniform vec3 sunD,fogC,camP,cA,cB,cC;uniform sampler2D nt;varying vec3 vW;' +
      'void main(){vec2 p=vW.xz*.0042+vec2(t*.0016,t*.0007);vec2 sd=normalize(sunD.xz+1e-4);' +
      'float n=texture2D(nt,p).r*.62+texture2D(nt,p*2.7+vec2(.31,t*.002)).r*.38;float nl=texture2D(nt,p+sd*.012).r*.62+texture2D(nt,(p+sd*.012)*2.7+vec2(.31,t*.002)).r*.38;' +
      'float c=smoothstep(.36,.66,n);float lit=clamp((n-nl)*9.+.5,0.,1.);' +
      'vec3 toP=normalize(vec3(vW.x-camP.x,0.,vW.z-camP.z));float sf=pow(max(dot(normalize(vec3(sd.x,0.,sd.y)),toP),0.),5.);' +
      'vec3 col=mix(cB,cA,c*(.55+.45*lit));col=mix(col,cC,sf*c*.7);col+=cC*.12*lit*c;' +
      'float d=length(vW.xz-camP.xz);float fk=1.-exp(-d*.0016);col=mix(col,fogC*(1.+sf*.3),clamp(fk,0.,1.));gl_FragColor=vec4(col,1.);' +
      '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    fog: false,
  }));
}
const DECAL_V = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
function fireStripMat() {
  return own(new THREE.ShaderMaterial({
    uniforms: { len: { value: 38 }, front: { value: 0 }, tail: { value: 0 }, warn: { value: 0 }, mode: { value: 0 }, t: { value: 0 } },
    vertexShader: DECAL_V, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    fragmentShader: 'varying vec2 vUv;uniform float len,front,tail,warn,mode,t;' + NOISE +
      'void main(){float s=vUv.y*len;float x=abs(vUv.x-.5)*2.;float edge=1.-smoothstep(.78,1.,x);vec3 col;float a;' +
      'if(mode<.5){float fill=step(s,warn*len);float st=.5+.5*sin(s*1.4-t*12.);float border=smoothstep(.8,.9,x)*(1.-smoothstep(.96,1.,x));' +
      'a=(border*1.1+fill*(.22+.3*st)*edge+(1.-fill)*.08*edge)*(.65+.35*sin(t*16.));col=mix(vec3(1.,.18,.06),vec3(1.,.8,.55),fill*st*.6);}' +
      'else{float on=step(tail,s)*step(s,front);float fl=n2(vec2(x*4.,s*.9-t*8.))*.55+n2(vec2(x*9.+3.,s*2.4-t*15.))*.45;float core=(1.-x*x)*(.3+fl*.95);' +
      'a=on*smoothstep(.28,.78,core)*edge*smoothstep(tail,tail+3.,s)*(1.-.5*smoothstep(front-1.5,front,s));col=mix(vec3(.85,.15,.02),vec3(1.,.66,.22),smoothstep(.6,1.1,core));a*=.9;}' +
      'gl_FragColor=vec4(col*(mode<.5?1.6:1.15),a);}',
  }));
}
function gateMat() {
  return own(new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, on: { value: 0 } }, vertexShader: DECAL_V, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    fragmentShader: 'varying vec2 vUv;uniform float t,on;' + NOISE +
      'void main(){vec2 p=vUv-.5;float r=length(p)*2.;float a=atan(p.y,p.x);float sw=n2(vec2(a*3.+t*.6+r*4.,r*6.-t*1.5));' +
      'float m=(1.-smoothstep(.86,1.,r));vec3 c=mix(vec3(1.,.45,.12),vec3(1.,.95,.75),pow(max(1.-r,0.),2.5));' +
      'float al=m*(.12+.35*sw)*(.35+on*.9)+m*pow(max(1.-r,0.),3.)*on;gl_FragColor=vec4(c*al*1.4,al);}',
  }));
}

/* ---------- العالم ---------- */
export function w18(K, L, S) {
  const cfg = {
    id: 'w18', name: 'عرش التنانين', sub: 'جزر الجمر المعلّقة', music: 'w18', killY: -24, motes: 0xffb070, shardTotal: 10, batch: true, batchCell: 40, stars: true,
    sky: { elev: 2, azim: 14, turb: 4, ray: 3.8, mie: 0.005, mieG: 0.95 }, exposure: 0.45, env: 0.42, fog: [0xd19e8a, 0.0022], sun: [0xffa766, 2.6], hemi: [0xffb79a, 0x2a1820, 0.95],
    spawn: { pos: new V(0, 0, -3.5), yaw: 0 },
  };
  const lite = !!S._lite, P = () => L.P || L.player;
  const tex = basaltTex();
  const topM = own(new THREE.MeshStandardMaterial({ map: tex.map, emissiveMap: tex.emi, emissive: 0xffffff, emissiveIntensity: 0.75, roughness: 0.84, metalness: 0.05 }));
  tex.map.repeat.set(1, 1);
  const colM = own(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.08, flatShading: true }));
  const pillarM = own(new THREE.MeshStandardMaterial({ color: 0x3b3236, roughness: 0.7, metalness: 0.08, flatShading: true }));
  const crM = own(new THREE.MeshStandardMaterial({ color: 0xffb05a, emissive: 0xff7a1a, emissiveIntensity: 1.7, roughness: 0.18, metalness: 0.1, flatShading: true }));
  const boneM = own(new THREE.MeshStandardMaterial({ color: 0xd9ccb2, roughness: 0.85, flatShading: true }));
  const ironM = own(new THREE.MeshStandardMaterial({ color: 0x3a3230, roughness: 0.42, metalness: 0.75, flatShading: true }));
  const plankM = mat('wood', { color: 0x9a7a66 });
  const sh = (n, x, y, z) => K.shard('w18-' + n, x, y, z, S.shards.includes('w18-' + n));
  const zoneOf = (x, z, w, d, y, pad = 1.2) => ({ x0: x - w / 2 + pad, x1: x + w / 2 - pad, z0: z - d / 2 + pad, z1: z + d / 2 - pad, y });

  /* ===== مجمّعات النسخ (InstancedMesh) ===== */
  const COLS = [], CRYS = [], LINKS = [], BONES = [], FARC = [], FARCR = [];
  const col = (x, yTop, z, r, len, shade = 0) => COLS.push([x, yTop, z, r, len, shade]);
  const cry = (x, y, z, s, down = false, tilt = 0.3) => CRYS.push([x, y, z, s, down, tilt]);
  /* جزيرة: أرضية بنقش البازلت + حزام أعمدة سداسية نازلة حولها + أعمدة معلّقة تحتها + بلّور */
  const isle = (x, y, z, w, d, o = {}) => {
    const b = K.plat({ x, y, z, w, d, h: 0.9, m: topM, rock: false, tile: 4 });
    const depth = o.depth ?? Math.min(14, 4 + Math.max(w, d) * 0.55), r = 0.85;
    /* الحزام: أعمدة ملاصقة للحافة، رؤوسها أوطى من الأرضية شوي (تبيّن وين الحافة) */
    const ring = (x0, z0, x1, z1) => { const L0 = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L0 / 1.45)); for (let i = 0; i <= n; i++) { const t = i / n, px = x0 + (x1 - x0) * t, pz = z0 + (z1 - z0) * t; const e = 1 - Math.abs(t - 0.5) * 2; col(px, y - 0.12 - rnd() * 0.5, pz, r * (0.85 + rnd() * 0.3), 1.5 + depth * (0.25 + 0.4 * e) * (0.6 + rnd() * 0.6), rnd()); } };
    const hx = w / 2 + 0.25, hz = d / 2 + 0.25;
    ring(x - hx, z - hz, x + hx, z - hz); ring(x + hx, z - hz, x + hx, z + hz); ring(x + hx, z + hz, x - hx, z + hz); ring(x - hx, z + hz, x - hx, z - hz);
    /* تحت الأرضية: عنقود أعمدة أطول بالنص (شكل جزيرة معلّقة) */
    for (let gx = -w / 2 + 1; gx <= w / 2 - 1; gx += 1.5) for (let gz = -d / 2 + 1; gz <= d / 2 - 1; gz += 1.3) {
      const e = 1 - Math.max(Math.abs(gx) / (w / 2), Math.abs(gz) / (d / 2)), px = x + gx + ((Math.round(gz / 1.3) & 1) ? 0.75 : 0), pz = z + gz;
      col(px, y - 0.85, pz, r * 1.05, 1 + depth * Math.pow(e, 0.8) * (0.75 + rnd() * 0.5), rnd());
    }
    /* بلّور معلّق تحت الجزيرة يضوي */
    const nc = Math.round((w * d) / 40); for (let i = 0; i < nc; i++) { const px = x + (rnd() - 0.5) * w * 0.7, pz = z + (rnd() - 0.5) * d * 0.7, e = 1 - Math.max(Math.abs(px - x) / (w / 2), Math.abs(pz - z) / (d / 2)); cry(px, y - 1.5 - depth * e * 0.7, pz, 0.6 + rnd() * 1.1, true); }
    /* بلّور وأعمدة واقفة على الحواف (تكسر شكل المربع) */
    if (!o.bare) { const ne = o.edge ?? Math.round((w + d) / 7); for (let i = 0; i < ne; i++) { const side = Math.floor(rnd() * 4), t = rnd() - 0.5, ex = side < 2 ? x + t * w * 0.9 : x + (side === 2 ? -1 : 1) * (w / 2 - 0.5), ez = side < 2 ? z + (side ? 1 : -1) * (d / 2 - 0.5) : z + t * d * 0.9; cry(ex, y, ez, 0.35 + rnd() * 0.45, false, 0.5); } }
    return b;
  };
  let PG = null;
  const pillarGeo = () => { if (PG) return PG; const a = new THREE.CylinderGeometry(1.42, 1.32, 1, 6).toNonIndexed(), b = new THREE.CylinderGeometry(1.32, 0.55, 7, 6).toNonIndexed(); b.translate(0, -4, 0);
    const pa = new Float32Array([...a.attributes.position.array, ...b.attributes.position.array]); PG = new THREE.BufferGeometry(); PG.setAttribute('position', new THREE.BufferAttribute(pa, 3)); PG.computeVertexNormals(); PG.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(pa.length / 3 * 2), 2)); return PG; };
  /* عمود بازلت تقدر توقف عليه (التصادم مربع ٢×٢، الشكل سداسي) */
  const pillar = (x, y, z, o = {}) => {
    const b = K.plat({ x, y, z, w: 2, d: 2, h: 1, m: pillarM, rock: false, move: o.move || null, sink: o.sink || null, crumble: false });
    b.mesh.geometry.dispose(); b.mesh.geometry = pillarGeo(); b.mesh.rotation.y = 0.26;
    if (o.sink) { const rg = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.32, 6), own(new THREE.MeshBasicMaterial({ color: 0xff4a1f, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }))); rg.rotation.x = -Math.PI / 2; rg.position.y = 0.52; b.mesh.add(rg); rg.userData.dyn = true; b.ring = rg; }
    if (o.move || o.sink) b.mesh.traverse((q) => (q.userData.dyn = true));
    return b;
  };
  /* سلسلة بين نقطتين (تتدلّى) */
  const chain = (a, b, sag, s = 1) => {
    const len = a.distanceTo(b) + sag * 1.2, n = Math.max(2, Math.round(len / (0.34 * s)));
    for (let i = 0; i <= n; i++) { const t = i / n; LINKS.push([a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - sag * 4 * t * (1 - t), a.z + (b.z - a.z) * t, t, s, i, a, b, sag]); }
  };
  const post = (x, y, z, h = 2.2) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, h, 6), pillarM); p.position.set(x, y + h / 2, z); p.castShadow = true; L.add(p); K.plat({ x, y: y + h, z, w: 0.45, d: 0.45, h, rock: false, hidden: true }).active = true; return new V(x, y + h - 0.15, z); };
  /* لوح جسر ينهار (لون خشب، توهّج كهرماني بدل البنفسجي) */
  const plank = (x, y, z, o = {}) => {
    const b = K.plat({ x, y, z, w: o.w ?? 2.4, d: o.d ?? 1.7, h: 0.32, m: plankM, rock: false, crumble: !o.move, move: o.move || null });
    if (!o.move) { b.mesh.material.color.setHex(0x8a6a58); const gl = b.mesh.children.find((c) => c.isSprite); if (gl) { gl.material.color.setHex(0xff8a3a); gl.material.opacity = 0.22; } }
    return b;
  };

  /* ===== أ) جزيرة البداية: هيكل تنين قديم ونقش القصة ===== */
  isle(0, 0, 0, 16, 14);
  isle(-10, 0, -2, 7, 8, { depth: 7 });
  isle(9, 0, 3, 6, 7, { depth: 6 });
  K.checkpoint(3.5, 0, -4.5, 0).on = true;
  /* ضلوع تنين قديم (أحفورة) + فقرات */
  for (let i = 0; i < 7; i++) { const z = -5 + i * 1.25, s = 2.3 + Math.sin((i / 6) * Math.PI) * 1.3; BONES.push([-9.6, 0, z, s, 0]); }
  for (let i = 0; i < 10; i++) BONES.push([-9.6, 0.25 + Math.sin(i * 0.4) * 0.1, -6.5 + i * 1.0, 0.5, 1]);
  K.note({ x: 4.8, y: 0, z: 2.5, title: 'نقش التنانين', text: 'من زمان كانت التنانين تحرس «المدار»، القلب اللي يربط العوالم. لما انكسر، آخرهم «الحارس الأخير» بلع أكبر شظية عشان يحميها… وما يعطيها إلا للي يثبت إنه يستاهل. عرشه فوق أعلى جزيرة.' });
  sh(1, -11.5, 0.9, -4.5);
  K.trigger({ x: 0, z: 2, r: 3.2, text: '🐉 شايف التنين اللي يدور بالسما؟ هذا «الحارس الأخير». عرشه فوق، ورا الجزر… يالله اطلع له.' });

  /* ===== ب) جسر السلاسل المكسور ===== */
  const pA = [post(-1.7, 0, 6.8), post(1.7, 0, 6.8)], pC = [post(-1.7, 1.5, 27.4), post(1.7, 1.5, 27.4)];
  chain(pA[0], pC[0], 1.4); chain(pA[1], pC[1], 1.4);
  [[9.4, 0], [12.2, 0.25], [15.0, 0.5], [17.9, 0.8], [20.8, 1.1], [23.7, 1.35]].forEach(([z, y], i) => plank(i % 2 ? 0.35 : -0.35, y, z));
  sh(2, 0, 2.3, 16.4);
  K.trigger({ x: 0, z: 6, r: 2.6, text: '⛓️ الجسر قديم ويتكسّر تحتك — لا توقف! كمّل لين الجزيرة الثانية.' });

  /* ===== ج) عشّ «تنانين الرماد» ===== */
  isle(0, 1.5, 34, 14, 12);
  isle(8.5, 1.5, 38.5, 5, 6, { depth: 6 });
  K.checkpoint(-4, 1.5, 29.5, 0);
  sh(3, 9.5, 2.4, 40);
  const nest = (x, y, z, R, eggs) => {
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + rnd() * 0.2; BONES.push([x + Math.cos(a) * R, y + 0.2 + rnd() * 0.25, z + Math.sin(a) * R, R * (0.55 + rnd() * 0.25), 2, a]); }
    const eg = []; for (let i = 0; i < eggs; i++) { const a = (i / eggs) * Math.PI * 2 + 0.4; eg.push([x + Math.cos(a) * R * 0.35, y + 0.42, z + Math.sin(a) * R * 0.35]); }
    return eg;
  };
  const EGGS = [...nest(-3.5, 1.5, 37, 1.6, 3)];
  K.trigger({ x: 0, y: 1.5, z: 30, r: 3, text: '🐲 عشّ «تنانين الرماد»! لما يرفع جناحه ويوقف بالجو = بينقض عليك. تحرّك على جنب، وبعدين اضربه ⚔️' });

  /* ===== د) صخور تتحرك فوق الفراغ + ريح ===== */
  const D1 = pillar(0, 2.0, 44.6, { move: { axis: 'x', amp: 3, speed: 0.8 } });
  pillar(0, 2.8, 50.0, { move: { axis: 'y', amp: 1.1, speed: 0.9, phase: 1 } });
  pillar(0, 3.5, 55.4, { move: { axis: 'x', amp: 3.2, speed: 0.75, phase: Math.PI } });
  pillar(0, 4.3, 60.8, { move: { axis: 'z', amp: 1.4, speed: 0.9 } });
  void D1;
  sh(4, 0, 4.9, 55.4);
  K.trigger({ x: 0, y: 1.5, z: 40, r: 2.8, text: '🌬️ الريح هنا قوية: لما تسمع صفير وتشوف خطوط الهوا… بعد ثانية تجيك هبّة تدفّك يمين. ثبّت أو قاومها.' });

  /* ===== هـ) غابة البلّور + لغز بلّورات الجمر ===== */
  isle(0, 5, 74, 16, 16);
  isle(-11, 5, 76, 6, 7, { depth: 7, bare: true });
  K.checkpoint(3.5, 5, 67.2, 0);
  sh(5, 7, 5.9, 80.5);
  /* عمود عالي بجدار ركض: فوقه شظية */
  K.plat({ x: -5.5, y: 9.2, z: 80.5, w: 2.4, d: 2.4, h: 4.2, m: pillarM, rock: false, run: true });
  sh(6, -5.5, 10.1, 80.5);
  for (let i = 0; i < 8; i++) { const a = rnd() * Math.PI * 2, r = 3 + rnd() * 4; cry(1.5 + Math.cos(a) * r, 5, 75 + Math.sin(a) * r, 0.8 + rnd() * 1.4, false, 0.25); }
  { const pz = { lit: [0, 0, 0], t: 0, solved: !!(S.stars && S.stars.w18 && S.stars.w18[1]) };
    const cage = K.cage({ x: -11, y: 5, z: 76.5, r: 1.1, h: 2.6 }); K.puzzleStar({ x: -11, y: 5, z: 76.5, id: 'w18-embers', got: pz.solved });
    const spots = [[-5, 69], [6, 72], [0, 79]];
    const crys = spots.map(([x, z], i) => {
      const m = own(new THREE.MeshStandardMaterial({ color: 0x4a3028, emissive: 0xff7a1a, emissiveIntensity: 0.12, roughness: 0.15, flatShading: true }));
      const parts = []; for (let k = 0; k < 6; k++) { const o = new THREE.OctahedronGeometry(0.38, 0), a = (k / 6) * Math.PI * 2, tall = k ? 1.6 + rnd() * 1.2 : 3.2; o.scale(0.55, tall, 0.55); o.rotateX(k ? Math.cos(a) * 0.45 : 0); o.rotateZ(k ? Math.sin(a) * 0.45 : 0); o.translate(k ? Math.cos(a) * 0.4 : 0, tall * 0.3, k ? Math.sin(a) * 0.4 : 0); parts.push(o.attributes.position.array); }
      const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(parts.flatMap((q) => [...q])), 3)); cg.computeVertexNormals();
      const cm = new THREE.Mesh(cg, m); cm.position.set(x, 5, z); cm.castShadow = true; cm.userData.dyn = true; L.add(cm); K.plat({ x, y: 7, z, w: 0.9, d: 0.9, h: 2, rock: false, hidden: true }).active = true;
      const gl = glowSprite(0xff8a2a, 4, 0.05); gl.position.set(x, 6, z); gl.userData.dyn = true; L.add(gl);
      const set = (on) => { m.emissiveIntensity = on ? 2.6 : 0.12; m.color.setHex(on ? 0xffb05a : 0x4a3028); gl.material.opacity = on ? 0.9 : 0.05; };
      set(pz.solved);
      K.usable({ pos: new V(x, 5, z), r: 1.6, label: '🔥 ولّع البلّورة', use: () => {
        if (pz.solved) { L.say('🔥 البلّورات مولّعة من قبل.'); return; }
        if (pz.lit[i] > 0) return; pz.lit[i] = 12; set(true); L.tone(440 + i * 120, 0.5); L.emit && L.emit(new V(x, 6.2, z), { color: 0xffa040, count: 30, speed: 4, up: 1, life: 0.8, size: 0.35, grav: -1 });
        const n = pz.lit.filter((v) => v > 0).length;
        if (n === 3) { pz.solved = true; cage.open(); L.shake(0.35); L.sfx('gate'); L.say('✨ الثلاث ولّعت مع بعض! القفص نزل — خذ النجمة ⭐'); }
        else L.say('🔥 ' + (n === 1 ? 'وحدة من ٣' : 'ثنتين من ٣') + ' — عندك ١٢ ثانية قبل ما تطفى أول وحدة!');
      } });
      return { set };
    });
    if (pz.solved) cage.open(true);
    L.anim.push((dt) => { if (pz.solved) return; for (let i = 0; i < 3; i++) if (pz.lit[i] > 0) { pz.lit[i] -= dt; if (pz.lit[i] <= 0) { pz.lit[i] = 0; crys[i].set(false); L.tone(220, 0.4); } } });
    K.trigger({ x: 0, y: 5, z: 68.5, r: 3, text: '🧩 بلّورات الجمر: ولّع الثلاث (✋) — كل وحدة تطفى بعد ١٢ ثانية. ولّعها كلها مع بعض!' }); }

  /* ===== و) درج أعمدة البازلت (بعضها ينزل تحتك) + ريح ===== */
  const SINK = { rate: 0.9, depth: 3 };
  [[2.2, 6.2, 85.4], [-1.2, 7.3, 88.9, 'sink'], [2.4, 8.4, 92.4], [-1.0, 9.4, 95.9, 'move'], [2.2, 10.4, 99.4, 'sink'], [-0.6, 11.4, 102.9], [1.4, 12.3, 106.2, 'sink']]
    .forEach(([x, y, z, k]) => pillar(x, y, z, k === 'sink' ? { sink: SINK } : k === 'move' ? { move: { axis: 'y', amp: 0.7, speed: 1.1 } } : {}));
  sh(7, -1.0, 10.9, 95.9);
  K.trigger({ x: 0, y: 5, z: 82, r: 3, text: '🪨 الأعمدة اللي حلقتها حمرا تنزل تحتك — نط بسرعة. والريح هنا تدفّك يسار!' });
  /* منصة قبل الجسر الأخير */
  isle(0, 13, 111, 7, 5, { depth: 6 });
  K.checkpoint(-2, 13, 110, 0);

  /* ===== ز) جسر العرش المكسور ===== */
  const pG = [post(-1.6, 13, 113.6), post(1.6, 13, 113.6)], pH = [post(-1.6, 14, 131.6), post(1.6, 14, 131.6)];
  chain(pG[0], pH[0], 1.2); chain(pG[1], pH[1], 1.2);
  plank(0, 13.2, 115.8); plank(0, 13.4, 118.7, { move: { axis: 'x', amp: 1.6, speed: 1.0 } }); plank(0.3, 13.6, 121.7);
  plank(0, 13.8, 124.7, { move: { axis: 'y', amp: 0.55, speed: 1.2 } }); plank(-0.3, 13.9, 127.6);
  sh(8, 0, 15.1, 121.7);
  K.trigger({ x: 0, y: 13, z: 112.5, r: 2.6, text: '🐉 العرش قدّامك… «الحارس الأخير» يشوفك.' });

  /* ===== ح) العرش: ساحة الحارس الأخير ===== */
  const AR = { c: new V(0, 14, 146), floor: 14, r: 15 };
  isle(0, 14, 146, 30, 22, { depth: 16, edge: 10 });
  isle(0, 14, 146, 20, 30, { depth: 14, bare: true });
  isle(0, 14, 163.5, 12, 6, { depth: 8, bare: true });
  K.checkpoint(-3, 14, 133.5, 0);
  /* حجارة منخفضة على الحواف (تمنع الطيحة بالغلط من ضربة) */
  const rim = (x, z, w, d) => { K.plat({ x, y: 14.8, z, w, d, h: 0.8, m: pillarM, rock: false }); };
  rim(-14.6, 146, 0.8, 21); rim(14.6, 146, 0.8, 21); rim(-7, 160.6, 6, 0.8); rim(7, 160.6, 6, 0.8);
  rim(-10.6, 159.4, 0.8, 2.6); rim(10.6, 159.4, 0.8, 2.6); rim(-10.6, 132.6, 0.8, 2.6); rim(10.6, 132.6, 0.8, 2.6); rim(-7, 131.4, 6, 0.8); rim(7, 131.4, 6, 0.8);
  /* أعمدة مكسورة حول الساحة (لها تصادم) */
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.39, x = Math.cos(a) * 12.2, z = 146 + Math.sin(a) * 9.5, h = 2 + (i % 3) * 1.4; col(x, 14 + h, z, 0.9, h + 6, 0.3); K.plat({ x, y: 14 + h, z, w: 1.4, d: 1.4, h, rock: false, hidden: true }).active = true; cry(x, 14 + h, z, 0.5, false, 0.4); }
  const NEST = new V(0, 14, 155.5);
  EGGS.push(...nest(NEST.x, 14, NEST.z, 3.4, 0));
  /* البوابة بين العوالم: حلقة بازلت كبيرة وقلب يضوي */
  const gate = new THREE.Group(); gate.position.set(0, 14, 164.5); L.add(gate);
  { const ring = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.75, 6, 36), pillarM); ring.position.y = 6.4; ring.castShadow = true; gate.add(ring);
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; cry(Math.cos(a) * 6.9, 14 + 6.4 + Math.sin(a) * 6.9, 164.5, 0.6 + (i % 3) * 0.25, false, 0); }
    [-1, 1].forEach((s) => { col(s * 5.4, 14 + 1.2, 164.5, 1.1, 8, 0.2); }); }
  const gM = gateMat(), gDisc = new THREE.Mesh(new THREE.CircleGeometry(5.6, 48), gM); gDisc.position.set(0, 6.4, 0.05); gDisc.userData.dyn = true; gate.add(gDisc);
  const gGlow = glowSprite(0xff9a3c, 16, 0.25); gGlow.position.set(0, 6.4, 0.5); gGlow.userData.dyn = true; gate.add(gGlow);
  const exit = K.portal({ x: 0, y: 14, z: 162.2, rot: Math.PI, to: 'hub', label: 'البوابة بين العوالم', color: 0xff9a3c, active: false });
  { const pl = new THREE.PointLight(0xff8a3a, 10, 22, 2); pl.position.set(0, 18, 160); L.add(pl); const pl2 = new THREE.PointLight(0xff9a40, 7, 14, 2); pl2.position.set(-3.5, 3.2, 37); L.add(pl2); L.lights += 2; }

  /* ===== بناء النسخ ===== */
  const fin = () => {
    /* أعمدة */
    const cg = new THREE.CylinderGeometry(1, 0.9, 1, 6, 1); cg.translate(0, -0.5, 0);
    const im = new THREE.InstancedMesh(cg, colM, COLS.length);
    COLS.forEach(([x, yTop, z, r, len, shd], i) => { _q.setFromEuler(_e.set(0, rnd() * 1.05, 0)); im.setMatrixAt(i, _m4.compose(_v.set(x, yTop, z), _q, _s.set(r, len, r))); const l = 0.1 + shd * 0.06; im.setColorAt(i, _c.setRGB(l * 1.1, l * 0.94, l * 1.04)); });
    im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); L.add(im);
    /* بلّور */
    const og = new THREE.OctahedronGeometry(0.5, 0); og.scale(0.55, 1.6, 0.55); og.translate(0, 0.7, 0);
    const ic = new THREE.InstancedMesh(og, crM, CRYS.length * 3);
    let n = 0; for (const [x, y, z, s, down, tilt] of CRYS) for (let k = 0; k < 3; k++) {
      const a = rnd() * Math.PI * 2, ss = s * (k ? 0.55 + rnd() * 0.3 : 1);
      _q.setFromEuler(_e.set((down ? Math.PI : 0) + (k ? Math.cos(a) * tilt * 1.6 : 0), a, k ? Math.sin(a) * tilt * 1.6 : 0));
      ic.setMatrixAt(n++, _m4.compose(_v.set(x + (k ? Math.cos(a) * s * 0.3 : 0), y, z + (k ? Math.sin(a) * s * 0.3 : 0)), _q, _s.set(ss, ss, ss)));
    }
    ic.count = n; ic.computeBoundingSphere(); L.add(ic);
    /* سلاسل */
    const lg = new THREE.TorusGeometry(1, 0.3, 4, 8); lg.scale(1.5, 1, 1);
    const il = new THREE.InstancedMesh(lg, ironM, LINKS.length), tn = new V(), X = new V(1, 0, 0), rq = new THREE.Quaternion();
    LINKS.forEach(([x, y, z, t, s, i, a, b, sag], j) => { const t2 = Math.min(1, t + 0.01); tn.set(b.x - a.x, (b.y - a.y) - sag * 4 * (1 - 2 * t2), b.z - a.z).normalize(); _q.setFromUnitVectors(X, tn); rq.setFromAxisAngle(X, (i & 1) * Math.PI / 2); _q.multiply(rq); il.setMatrixAt(j, _m4.compose(_v.set(x, y, z), _q, _s.setScalar(0.12 * s))); });
    il.castShadow = true; il.computeBoundingSphere(); L.add(il);
    /* عظام: ضلوع (قوس)، فقرات، أغصان العش */
    const rib = new THREE.TorusGeometry(1, 0.06, 5, 14, Math.PI * 0.86); rib.rotateZ(Math.PI * 0.07);
    const vert = new THREE.IcosahedronGeometry(0.5, 0), twig = new THREE.CylinderGeometry(0.06, 0.09, 1, 5); twig.rotateZ(Math.PI / 2);
    const kinds = [rib, vert, twig].map((g, k) => { const L0 = BONES.filter((q) => q[4] === k); const m = new THREE.InstancedMesh(g, boneM, Math.max(1, L0.length)); L0.forEach(([x, y, z, s, , a = 0], i) => {
      if (k === 0) { _q.setFromEuler(_e.set(0, Math.PI / 2, 0)); m.setMatrixAt(i, _m4.compose(_v.set(x, y, z), _q, _s.set(s * 0.95, s, s))); }
      else if (k === 1) { _q.setFromEuler(_e.set(rnd(), rnd(), rnd())); m.setMatrixAt(i, _m4.compose(_v.set(x, y, z), _q, _s.set(s, s * 0.8, s * 1.2))); }
      else { _q.setFromEuler(_e.set((rnd() - 0.5) * 0.5, -a + Math.PI / 2 + (rnd() - 0.5) * 0.6, (rnd() - 0.5) * 0.4)); m.setMatrixAt(i, _m4.compose(_v.set(x, y, z), _q, _s.set(s, 1.6, 1.6))); }
    }); m.count = L0.length; m.castShadow = true; m.computeBoundingSphere(); L.add(m); return m; });
    void kinds;
    /* بيض يضوي */
    const eggM = own(new THREE.MeshStandardMaterial({ color: 0xffc27a, emissive: 0xff7a1a, emissiveIntensity: 0.9, roughness: 0.25, flatShading: true }));
    const eg = new THREE.SphereGeometry(0.34, 7, 5); eg.scale(1, 1.3, 1);
    const ie = new THREE.InstancedMesh(eg, eggM, EGGS.length); EGGS.forEach(([x, y, z], i) => ie.setMatrixAt(i, _m4.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rnd() * 0.4, 0, rnd() * 0.4)), _s.setScalar(1)))); ie.computeBoundingSphere(); L.add(ie);
  };

  /* ===== المنظر البعيد: بحر غيم، أبراج بازلت، جزر بعيدة، قمر مكسور ===== */
  {
    const sunDir = new V().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - cfg.sky.elev), THREE.MathUtils.degToRad(cfg.sky.azim));
    const sm = cloudSeaMat(sunDir, cfg.fog[0]), sea = new THREE.Mesh(new THREE.CircleGeometry(2400, 48).rotateX(-Math.PI / 2), sm);
    sea.position.set(0, -27, 80); sea.frustumCulled = false; sea.userData.far = true; sea.userData.dyn = true; sea.renderOrder = -1; L.add(sea);
    L.anim.push((dt, t) => { sm.uniforms.t.value = t; const c = L.cam && L.cam.target; if (c) sm.uniforms.camP.value.set(c.x, 0, c.z); });
    K.clouds({ y: -24, n: 55, color: 0xffc4a8, opacity: 0.7, spread: 420 });
    /* أبراج بازلت بعيدة طالعة من الغيم + جزر طايرة */
    for (let i = 0; i < 26; i++) { const a = rnd() * Math.PI * 2, r = 260 + rnd() * 420, hh = 60 + rnd() * 170, rr = 6 + rnd() * 12; FARC.push([Math.cos(a) * r, -40 + hh, 80 + Math.sin(a) * r, rr, hh, rnd() * 0.5]); for (let k = 0; k < 3; k++) FARC.push([Math.cos(a) * r + (rnd() - 0.5) * rr * 2.5, -40 + hh * (0.5 + rnd() * 0.4), 80 + Math.sin(a) * r + (rnd() - 0.5) * rr * 2.5, rr * 0.6, hh * 0.6, rnd() * 0.5]); }
    for (let i = 0; i < 16; i++) { const a = rnd() * Math.PI * 2, r = 70 + rnd() * 150, y = -8 + rnd() * 40, w = 4 + rnd() * 8, X = Math.cos(a) * r, Z = 80 + Math.sin(a) * r * 1.2;
      if (Math.abs(X) < 30 && Z > -20 && Z < 175) continue;
      for (let k = 0; k < 7; k++) { const ox = (rnd() - 0.5) * w, oz = (rnd() - 0.5) * w, e = 1 - Math.hypot(ox, oz) / w; FARC.push([X + ox, y, Z + oz, w * 0.22, 2 + w * 1.4 * e, rnd()]); }
      FARCR.push([X, y, Z, w * 0.35]); }
    const fg = new THREE.CylinderGeometry(0.62, 1, 1, 6, 1); fg.translate(0, -0.5, 0);
    const fm = new THREE.InstancedMesh(fg, colM, FARC.length);
    FARC.forEach(([x, y, z, r, h, sd], i) => { fm.setMatrixAt(i, _m4.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(0, rnd(), 0)), _s.set(r, h, r))); const l = 0.12 + sd * 0.08; fm.setColorAt(i, _c.setRGB(l * 1.15, l * 0.92, l * 1.05)); });
    fm.computeBoundingSphere(); fm.userData.far = true; fm.userData.nobatch = true; L.add(fm);
    const og = new THREE.OctahedronGeometry(0.5, 0); og.scale(0.55, 1.6, 0.55); og.translate(0, 0.7, 0);
    const fc = new THREE.InstancedMesh(og, crM, FARCR.length * 2); let n = 0;
    FARCR.forEach(([x, y, z, s]) => { for (let k = 0; k < 2; k++) fc.setMatrixAt(n++, _m4.compose(_v.set(x + k * s * 0.6, y, z), _q.setFromEuler(_e.set(0, rnd() * 3, k * 0.4)), _s.setScalar(s * (k ? 0.6 : 1)))); });
    fc.count = n; fc.computeBoundingSphere(); fc.userData.far = true; L.add(fc);
    /* قمر مكسور بعيد (العوالم تتفكك بدون الشظايا) */
    const mc = document.createElement('canvas'); mc.width = mc.height = 256; const g = mc.getContext('2d');
    const grd = g.createRadialGradient(100, 96, 10, 128, 128, 128); grd.addColorStop(0, '#fff4ea'); grd.addColorStop(0.65, '#efc6cf'); grd.addColorStop(1, '#a87394'); g.fillStyle = grd; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill();
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(120,60,90,${0.08 + rnd() * 0.16})`; g.beginPath(); g.arc(30 + rnd() * 196, 30 + rnd() * 196, 3 + rnd() * 18, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(255,170,90,.9)'; g.lineWidth = 3; g.shadowColor = '#ff9a3c'; g.shadowBlur = 8; g.beginPath(); g.moveTo(60, 70); g.lineTo(110, 120); g.lineTo(96, 170); g.moveTo(110, 120); g.lineTo(170, 132); g.lineTo(206, 110); g.stroke();
    const mt = new THREE.CanvasTexture(mc); mt.colorSpace = THREE.SRGBColorSpace;
    const moon = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: mt, fog: false, transparent: true, depthWrite: false })));
    const md = new V().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 17), THREE.MathUtils.degToRad(cfg.sky.azim + 58));
    moon.position.copy(md).multiplyScalar(1700).add(new V(0, 0, 80)); moon.scale.setScalar(210); moon.userData.far = true; moon.userData.keepVis = true; L.add(moon);
    const halo = glowSprite(0xffc9a8, 520, 0.16); halo.material.fog = false; halo.position.copy(moon.position); halo.userData.far = true; halo.userData.keepVis = true; L.add(halo);
  }

  /* ===== «تنانين الرماد» (أعداء حقيقيين بنظام الأعداء: الضرب، الصد، الموت) ===== */
  const wKind = makeDragonKind(KINDS.wyvern), WS = 0.26;
  const wyvBuild = (game) => {
    const D = spawnDragon(wKind, { eyeS: 1 }); const g = new THREE.Group(), inner = new THREE.Group(), rig = new THREE.Group(); g.add(inner); inner.add(rig); rig.add(D.root);
    D.root.scale.setScalar(WS); D.root.position.y = FOOT_H * WS; rig.position.y = 1;
    return { g, inner, body: D.mesh, head: D.bones.head, arms: [new THREE.Object3D(), new THREE.Object3D()], eyes: D.eyes, bodyM: D.mats[0], aura: new THREE.Object3D(), cone: null, D, rig, g0: game };
  };
  const wyvThink = (e, dt) => {
    const d = e.def; e.pa = (e.pa ?? rnd() * 6) + dt * 1.5 / 2.4;
    const tx = d.x + Math.cos(e.pa) * 2.4, tz = d.z + Math.sin(e.pa) * 2.4, mx = tx - e.pos.x, mz = tz - e.pos.z, ml = Math.hypot(mx, mz);
    if (ml > 0.2) { const sp = Math.min(1.8, ml * 3); e.pos.x += (mx / ml) * sp * dt; e.pos.z += (mz / ml) * sp * dt; e.yaw += angDiff(e.yaw, Math.atan2(mx, mz)) * kf(0.1, dt); }
    return 'walk';
  };
  const wyvAnim = (e, dt, anim) => {
    const m = e.m, D = m.D; if (!D) return;
    let hov = 1.0 + 0.18 * Math.sin(e.t * 2.1 + e.def.x), flap = 0.75, rate = 1.7, k = 0.08, jaw = 0, pitch = 0.15, legs = 0.2, rear = 0, throat = 0, rx = 0;
    if (anim === 'walk') { hov = 1.15 + 0.15 * Math.sin(e.t * 2.4); flap = 0.85; rate = 1.9; }
    if (anim === 'windup') { const w = Math.min(1, e.t / 1.2); hov = 1.4 + w * 1.1; flap = 1; rate = 2.2 + w * 1.2; k = 0.1; jaw = 0.15 + w * 0.5; pitch = 0.45; legs = 1; rear = Math.min(1, w * 1.6); throat = w; rx = -0.25; e.m.eyes.forEach((q) => q.scale.setScalar(0.8 + w * 1.6 + Math.sin(e.t * 30) * 0.2)); }
    if (anim === 'strike') { hov = 0.35; flap = 0.5; rate = 1.2; k = 0.4; jaw = 1; pitch = 0.6; legs = 1; throat = 0.5; rx = 0.35; }
    if (anim === 'stagger') { hov = 1.7; flap = 0.35; rate = 1; k = 0.25; pitch = -0.4; }
    if (e.st === 'dying') { flap = 0.2; legs = 0.3; if (Math.random() < dt * 20 && m.g0 && m.g0.fx) m.g0.fx.emit(_v.set(e.pos.x, e.pos.y + 1.4, e.pos.z), { color: 0xffa040, count: 2, speed: 2, life: 0.9, size: 0.3, grav: -2 }); }
    m.rig.position.y += (hov - m.rig.position.y) * kf(k, dt);
    m.rig.rotation.x += (rx - m.rig.rotation.x) * kf(0.18, dt); /* ميلان الجسم ينعّم (ما ينط بين الحالات) */
    m.rear = (m.rear || 0) + (rear - (m.rear || 0)) * kf(rear > (m.rear || 0) ? 0.08 : 0.25, dt);
    D.pose(dt, { flap, rate, fold: 0, legs, yaw: 0, pitch, jaw, sway: 0.25, rear: m.rear, throat });
    /* الضربة: وميض أبيض بدل لون الأعداء الافتراضي */
    const bm = m.bodyM; if (bm && bm.emissive) { bm.emissive.setHex(e.flash > 0 ? 0xffffff : 0x000000); bm.emissiveIntensity = e.flash > 0 ? 0.6 : 0; }
  };
  const wyv = (x, y, z, zn) => K.enemy({ x, y, z, zone: zn, build: wyvBuild, think: wyvThink, anim: wyvAnim, hp: 4, speed: 3.6, windup: 1.2, wyvern: true });
  { const zc = zoneOf(0, 34, 14, 12, 1.5); wyv(-2.5, 1.5, 35, zc); wyv(3, 1.5, 36.5, zc); }
  { const ze = zoneOf(0, 74, 16, 16, 5); wyv(-3, 5, 76, ze); wyv(4, 5, 77, ze); }
  wyv(1.5, 13, 111.5, zoneOf(0, 111, 7, 5, 13, 0.9));

  /* ===== الريح: هبّات لها تحذير (صفير + خطوط هوا) ١٫٢ث قبل الدفّة ===== */
  const GUSTS = [{ x0: -12, x1: 12, z0: 42, z1: 63.5, y0: 0, y1: 10, dir: -1, per: 7, off: 0, st: 0 }, { x0: -9, x1: 9, z0: 83, z1: 108, y0: 4, y1: 17, dir: 1, per: 6.5, off: 3, st: 0 }];
  const ribM = own(new THREE.MeshBasicMaterial({ color: 0xfff0e0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  const ribG = new THREE.PlaneGeometry(5, 0.05); const ribs = new THREE.InstancedMesh(ribG, ribM, 18); ribs.frustumCulled = false; ribs.userData.dyn = true; L.add(ribs);
  const RIB = Array.from({ length: 18 }, () => ({ x: 0, y: 0, z: 0, ph: rnd() }));
  L.anim.push((dt, t) => {
    const p = P(); if (!p) return; let show = 0, gDir = 1;
    for (const g of GUSTS) {
      const ph = (t + g.off) % g.per, warn = ph >= g.per - DRAGON.gustT - DRAGON.gustWarn && ph < g.per - DRAGON.gustT, on = ph >= g.per - DRAGON.gustT;
      const near = p.pos.x > g.x0 - 10 && p.pos.x < g.x1 + 10 && p.pos.z > g.z0 - 6 && p.pos.z < g.z1 + 6 && p.pos.y > g.y0 - 4 && p.pos.y < g.y1 + 4;
      const st = on ? 2 : warn ? 1 : 0; if (st !== g.st) { g.st = st; if (near && st === 1 && L.snd) L.snd.noise(1.2, 900, 2, 0.05, 'bandpass', 0, 2400); if (near && st === 2 && L.snd) L.snd.noise(1.6, 500, 0.8, 0.09, 'bandpass', 0, 260); }
      if (near) { show = Math.max(show, st === 2 ? 0.55 : st === 1 ? 0.22 : 0); gDir = g.dir; }
      const inside = p.pos.x > g.x0 && p.pos.x < g.x1 && p.pos.z > g.z0 && p.pos.z < g.z1 && p.pos.y > g.y0 && p.pos.y < g.y1;
      if (on && inside && p.hp > 0) { const k = Math.min(1, (ph - (g.per - DRAGON.gustT)) / 0.3); p.pos.x += g.dir * DRAGON.gustPush * k * dt * (p.onGround ? 1 : 0.85); }
    }
    ribM.opacity += (show - ribM.opacity) * kf(0.15, dt);
    if (ribM.opacity > 0.01) RIB.forEach((r, i) => {
      r.ph += dt * (show > 0.4 ? 0.9 : 0.45); if (r.ph > 1) { r.ph -= 1; r.y = p.pos.y + rnd() * 5 - 0.5; r.z = p.pos.z + (rnd() - 0.5) * 16; r.off = (rnd() - 0.5) * 6; }
      const x = p.pos.x - gDir * 14 + gDir * r.ph * 28 + (r.off || 0);
      ribs.setMatrixAt(i, _m4.compose(_v.set(x, r.y + Math.sin(r.ph * 6 + i) * 0.3, r.z), _q.setFromEuler(_e.set(0, 0, Math.sin(r.ph * 5 + i) * 0.08)), _s.set(0.6 + Math.sin(r.ph * Math.PI) * 0.8, 1, 1)));
    });
    ribs.instanceMatrix.needsUpdate = true;
  });

  /* ===== جمر طاير بالهوا حول البطل ===== */
  { let acc = 0; L.anim.push((dt) => { const p = P(); if (!p || !L.emit) return; acc += dt * (lite ? 3 : 7); while (acc > 1) { acc--; L.emit(_v.set(p.pos.x + (rnd() - 0.5) * 26, p.pos.y - 3 + rnd() * 8, p.pos.z + (rnd() - 0.5) * 26 + 4), { color: rnd() > 0.4 ? 0xff8a2a : 0xffc46a, count: 1, speed: 0.4, up: 1, life: 3.5, size: 0.14 + rnd() * 0.08, grav: -0.25, drag: 0.3 }); } }); }

  /* ===== الحارس الأخير ===== */
  guardian(K, L, S, AR, NEST, exit, { gM, gGlow, sh, lite });

  /* القصة أول مرة */
  setTimeout(() => !L.dead && L.guide && L.guide({ id: 'w18_intro', ico: '🐉', title: 'عرش التنانين',
    short: '🐉 اطلع لعرش «الحارس الأخير» فوق أعلى جزيرة',
    lines: ['لما انكسر «المدار»، بلع «الحارس الأخير» أكبر شظية عشان يحميها.', 'هو حارس البوابة بين العوالم، وعرشه فوق أعلى جزيرة.', 'الطريق صعب: جسور تنهار، صخور تتحرك، ريح تدفّك، و«تنانين الرماد» تحرس.', 'يا تكسب ثقته… يا تغلبه 🔥'] }), 1300);

  fin();
  return cfg;
}

/* ---------- «الحارس الأخير»: طيران، خط نار، حمم، ونزول للعش ---------- */
function guardian(K, L, S, AR, NEST, exit, X) {
  const kind = makeDragonKind(KINDS.guardian), D = spawnDragon(kind, { eyeS: 1.4 }), SC = 0.82;
  D.root.scale.setScalar(SC); L.add(D.root);
  const P = () => L.P || L.player, floor = AR.floor;
  const B = { pos: new V(-40, 34, 40), prev: new V(-40, 34, 40), dir: new V(1, 0, 0), yaw: Math.PI / 2, pitch: 0, roll: 0, yawRate: 0, st: 'roam', t: 0, a: 0, speed: DRAGON.circleSpeed,
    hp: DRAGON.hp, max: DRAGON.hp, path: null, s: 0, queue: [], fight: false, flash: 0, fireHits: 0, fails: 0, assist: false, landHits: 0, roarT: 6, act: null, phase: 1, tame: false, groundYaw: Math.PI };
  const AC = new V(AR.c.x, floor + 15, AR.c.z), RAD = 24;
  /* --- التحذيرات على الأرض --- */
  const decal = (geo, color) => { const m = new THREE.Mesh(geo, own(new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }))); m.visible = false; m.userData.dyn = true; m.renderOrder = 2; L.add(m); return m; };
  const ringG = new THREE.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2), discG = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2);
  const mkRing = () => ({ o: decal(ringG, 0xff3b1f), f: decal(discG, 0xff5a2a), on: false, k: 0, x: 0, z: 0, r: 1, glob: null });
  const RINGS = [mkRing(), mkRing(), mkRing(), mkRing(), mkRing()];
  const setRing = (R, x, z, r, k) => { R.on = true; R.x = x; R.z = z; R.r = r; R.k = k; for (const m of [R.o, R.f]) { m.visible = true; m.position.set(x, floor + 0.06, z); } R.o.scale.setScalar(r); R.f.scale.setScalar(Math.max(0.01, r * k)); };
  const offRing = (R) => { R.on = false; R.o.visible = R.f.visible = false; if (R.glob) R.glob.visible = false; };
  const coneHalf = DRAGON.coneHalf, coneG = new THREE.CircleGeometry(1, 24, -Math.PI / 2 - coneHalf, coneHalf * 2).rotateX(-Math.PI / 2);
  const cone = decal(coneG, 0xff4a1f), coneF = decal(coneG, 0xff7a2a);
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.5, 0, 1, 0.5, 0, 1], 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)); sg.setIndex([0, 2, 1, 1, 2, 3]);
  const stripM = fireStripMat(), strip = new THREE.Mesh(sg, stripM); strip.visible = false; strip.userData.dyn = true; strip.renderOrder = 2; strip.frustumCulled = false; L.add(strip);
  const globs = RINGS.map((R) => { const g = glowSprite(0xffa040, 2.2, 1); g.visible = false; g.userData.dyn = true; L.add(g); R.glob = g; return g; });
  void globs;
  /* 🔥 نار من الفم (مخروط بشيدر) + نور الشظية وقت المشهد */
  const fire = makeFire(); L.add(fire.mesh);
  const orb = glowSprite(0xffe2a0, 1.6, 0); orb.visible = false; orb.userData.dyn = true; L.add(orb);
  const fireTo = new V(), fireAt = new V();
  const snd = (fn) => { try { if (L.snd) fn(L.snd); } catch (e) { /* الصوت اختياري */ } };
  const roar = (v = 1) => snd((s) => { s.tone(170, 60, 1.5, 'sawtooth', 0.07 * v); s.tone(120, 48, 1.6, 'square', 0.035 * v); s.noise(1.3, 380, 0.7, 0.07 * v, 'lowpass', 0, 160); });
  const breathSnd = () => snd((s) => s.noise(2.2, 900, 0.5, 0.11, 'bandpass', 0, 300));
  const emit = (p, o) => L.emit && L.emit(p, o);
  /* التنبيه قبل النار: شهقة طويلة (هوا ينسحب) + شرار ودخان من الخشم — الحلق يتوهّج بالشيدر */
  const intake = () => snd((s) => { s.noise(1.25, 300, 1.2, 0.07, 'bandpass', 0, 1400); s.tone(70, 110, 1.2, 'sine', 0.05); });
  const _sm = new V(); let smAcc = 0;
  const smoke = (dt, k) => {
    smAcc += dt * (4 + k * 16); if (smAcc < 1) return; smAcc = 0; D.mouth.getWorldPosition(_sm);
    emit(_sm, { color: Math.random() < 0.55 ? 0xffb050 : 0x4a3a36, count: 1, speed: 0.8, up: 1.2, life: 0.9, size: 0.35, grav: -0.8, drag: 0.6 });
  };
  const warnT = () => (B.assist ? DRAGON.warnAssist : DRAGON.warn);

  /* --- مسارات الطيران --- */
  const hermite = (p0, m0, p1, m1, n, out) => { for (let i = 1; i <= n; i++) { const t = i / n, t2 = t * t, t3 = t2 * t; out.push(new V().addScaledVector(p0, 2 * t3 - 3 * t2 + 1).addScaledVector(m0, t3 - 2 * t2 + t).addScaledVector(p1, -2 * t3 + 3 * t2).addScaledVector(m1, t3 - t2)); } };
  const mkPath = (pts) => { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1])); return { pts, cum, len: cum[cum.length - 1] }; };
  const pathAt = (pa, s, out) => { const c = pa.cum; if (s >= pa.len) return out.copy(pa.pts[pa.pts.length - 1]); let i = 1; while (c[i] < s) i++; const k = (s - c[i - 1]) / Math.max(1e-6, c[i] - c[i - 1]); return out.copy(pa.pts[i - 1]).lerp(pa.pts[i], k); };
  const distTo = (pa, pt) => { let best = 1e9, bs = 0; pa.pts.forEach((q, i) => { const d = q.distanceToSquared(pt); if (d < best) { best = d; bs = pa.cum[i]; } }); return bs; };
  const circlePos = (a, out) => out.set(AC.x + Math.cos(a) * RAD, AC.y + Math.sin(a * 2) * 1.2, AC.z + Math.sin(a) * RAD);
  const angOf = (p) => Math.atan2(p.z - AC.z, p.x - AC.x);

  /* --- الهجمات --- */
  const A = { line: null };
  const startPass = () => {
    const p = P().pos, T = new V(p.x, floor, p.z), dc = T.clone().sub(AR.c); dc.y = 0; if (dc.length() > 11) T.copy(AR.c).add(dc.setLength(11)).setY(floor);
    const a0 = angOf(B.pos), A2 = circlePos(a0 + 0.95, new V()); A2.y = floor + 10;
    const dir = T.clone().sub(A2).setY(0).normalize(), dA = Math.hypot(T.x - A2.x, T.z - A2.z), Ap = A2.clone().addScaledVector(dir, Math.max(6, dA - DRAGON.lineLen / 2)).setY(floor);
    const Bp = Ap.clone().addScaledVector(dir, DRAGON.lineLen), B2 = Bp.clone().addScaledVector(dir, 16).setY(floor + 13);
    const ex = circlePos(angOf(B2) + 0.7, new V()), exT = new V(-Math.sin(angOf(B2) + 0.7), 0, Math.cos(angOf(B2) + 0.7)).multiplyScalar(30);
    const pts = [B.pos.clone()]; const L1 = B.pos.distanceTo(A2);
    hermite(B.pos, B.dir.clone().multiplyScalar(L1 * 0.9), A2, dir.clone().multiplyScalar(L1 * 0.9), 30, pts);
    const lowA = Ap.clone().setY(floor + 8), lowB = Bp.clone().setY(floor + 8.5);
    pts.push(lowA); for (let i = 1; i <= 12; i++) pts.push(lowA.clone().lerp(lowB, i / 12)); pts.push(B2);
    hermite(B2, dir.clone().multiplyScalar(30), ex, exT, 24, pts);
    B.path = mkPath(pts); B.s = 0; B.speed = B.phase >= 3 ? DRAGON.passSpeed3 : DRAGON.passSpeed;
    A.line = { A: Ap, B: Bp, dir, sA: distTo(B.path, lowA), warn: -1, fire: false, done: false };
    strip.position.set(Ap.x, floor + 0.07, Ap.z); strip.rotation.set(0, Math.atan2(dir.x, dir.z), 0); strip.scale.set(DRAGON.fireHalfW * 2.2, 1, DRAGON.lineLen); stripM.uniforms.len.value = DRAGON.lineLen;
    B.st = 'pass'; B.t = 0;
  };
  const startRain = () => {
    const p = P().pos, n = B.phase >= 3 ? 5 : 4; B.rain = [];
    for (let i = 0; i < n; i++) {
      let x = p.x, z = p.z; if (i) { const a = rnd() * Math.PI * 2, r = 4 + rnd() * 3.5; x += Math.cos(a) * r; z += Math.sin(a) * r; }
      const dc = Math.hypot(x - AR.c.x, z - AR.c.z); if (dc > 13) { x = AR.c.x + (x - AR.c.x) * 13 / dc; z = AR.c.z + (z - AR.c.z) * 13 / dc; }
      B.rain.push({ x, z, t: -i * 0.35, R: RINGS[i], from: null });
    }
    roar(0.6); B.st = 'circle'; B.t = 0; B.raining = true;
  };
  const startLand = () => {
    const H = NEST.clone().add(new V(0, 7, 4)), pts = [B.pos.clone()], L1 = B.pos.distanceTo(H);
    hermite(B.pos, B.dir.clone().multiplyScalar(L1), H, new V(0, -4, -10), 30, pts);
    const T = NEST.clone().setY(floor + FOOT_H * SC); for (let i = 1; i <= 10; i++) pts.push(H.clone().lerp(T, i / 10));
    B.path = mkPath(pts); B.s = 0; B.speed = 12; B.st = 'land'; B.t = 0; B.landWarned = false;
  };
  const takeOff = (gentle) => {
    const up = NEST.clone().setY(floor + 12), pts = [B.pos.clone()]; for (let i = 1; i <= 8; i++) pts.push(B.pos.clone().lerp(up, i / 8));
    const a = angOf(NEST) + 0.8, ex = circlePos(a, new V()); hermite(up, new V(0, 6, -14), ex, new V(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(30), 24, pts);
    B.path = mkPath(pts); B.s = 0; B.speed = gentle ? 4.5 : 6; B.st = 'takeoff'; B.t = 0; roar(gentle ? 0.35 : 0.8);
    const p = P(); if (!gentle && p && p.pos.distanceTo(NEST) < 10) B.gust = 0.8;
    emit(NEST.clone().setY(floor + 0.3), { color: 0xd9b89a, count: 40, speed: 9, flat: true, life: 0.9, size: 0.7, grav: 0 });
  };
  const nextAct = () => {
    if (!B.queue.length) B.queue = B.assist ? ['pass', 'land'] : B.phase === 1 ? ['pass', 'pass', 'land'] : B.phase === 2 ? ['pass', 'rain', 'pass', 'land'] : ['pass', 'rain', 'pass', 'rain', 'land'];
    const a = B.queue.shift(); if (a === 'pass') startPass(); else if (a === 'rain') startRain(); else startLand();
  };
  const clearAttacks = () => { RINGS.forEach(offRing); strip.visible = false; cone.visible = coneF.visible = false; A.line = null; B.raining = false; B.rain = null; B.gAtk = null; fire.stop(); B.tRear = 0; B.tThroat = 0; };

  /* --- ضرب الحارس (نفس نظام ضربات البطل: hitArc / hitRadius) --- */
  const HP = [new V(), new V(), new V()], HR = [1.5, 0.9, 1.3], LOC = [new V(0, 0.4, 1.0), new V(0, 2.6, 5.6), new V(0, 0.2, -1.8)];
  const vulnerable = () => B.st === 'ground' && !B.tame;
  const hurt = (dmg, from, pt) => {
    if (!vulnerable()) return false; dmg *= B.assist ? 1.5 : 1; B.hp = Math.max(0, B.hp - dmg); B.landHits += dmg; B.flash = 0.2;
    emit(pt.clone(), { color: 0xffffff, count: 14, speed: 7, life: 0.25, size: 0.2, grav: 4 }); emit(pt.clone(), { color: 0xff9a3c, count: 20, speed: 4, life: 0.6, size: 0.35, grav: 2 });
    snd((s) => s.tone(110, 70, 0.25, 'sawtooth', 0.06)); if (L.sfx) L.sfx('hit');
    const k = B.hp / B.max;
    if (B.phase === 1 && k <= 0.62) { B.phase = 2; B.queue = []; L.say('🔥 الحارس عصّب! صار يرمي حمم من السما — انتبه للدوائر الحمرا.'); roar(1); }
    else if (B.phase === 2 && k <= 0.3) { B.phase = 3; B.queue = []; L.say('⚡ آخر قوته! صار أسرع — ركّز.'); roar(1); }
    if (B.hp <= 0) tame();
    return true;
  };
  const near3 = (p, extra) => { let best = null, bd = 1e9; for (let i = 0; i < 3; i++) { const d = Math.hypot(HP[i].x - p.x, HP[i].z - p.z) - HR[i] - extra; if (d < bd) { bd = d; best = i; } } return [best, bd]; };
  L.foes = {
    hitArc(p, yaw, range, cosMin, dmg) {
      if (!vulnerable() || Math.abs(p.y - floor) > 3) return 0; const fx = Math.sin(yaw), fz = Math.cos(yaw);
      for (let i = 0; i < 3; i++) { const dx = HP[i].x - p.x, dz = HP[i].z - p.z, d = Math.hypot(dx, dz); if (d > range + HR[i]) continue; if (d > HR[i] + 0.4 && (dx * fx + dz * fz) / d < cosMin - 0.2) continue; return hurt(dmg, p, HP[i]) ? 1 : 0; }
      return 0;
    },
    hitRadius(p, r, dmg) { if (!vulnerable() || Math.abs(p.y - floor) > 3.5) return 0; const [i, d] = near3(p, 0); return d < r ? (hurt(dmg, p, HP[i]) ? 1 : 0) : 0; },
    nearest(p, maxD) { if (!vulnerable()) return null; const [i, d] = near3(p, 0); return d < maxD ? { pos: new V(HP[i].x, floor, HP[i].z) } : null; },
  };
  L.bossBar = () => (B.fight && !B.tame ? { name: '🐉 الحارس الأخير', k: B.hp / B.max } : null);

  /* --- الثقة: ما يموت. مشهد قصير (~٩ ثواني، أي زر أو لمسة تتخطاه): ينزّل راسه، البطل يلمس جبهته، ونور الشظية يمشي من صدره لكف البطل --- */
  const LINES = ['«ما كنت أبي أهزمك… كنت أبي أعرف إذا تستاهل.»', '«حميت هالنور من يوم انكسر المدار… الحين صار أمانة عندك، يا حامل الوصل.»'];
  const CS = { on: false, t: 0, shot: 0, cut: true, cp: new V(), cl: new V(), walk: false, reachW: 0, bow: 0, padj: 0, flow: -1, closeE: 0, skip: false, ui: null, yaw: Math.PI, ang: 0, gave: false, rel: false,
    S: new V(), F: new V(), Rt: new V(), t2: 0, t3: 0, touchT: -1, sub1: false, heart: 0, side: 1 };
  const HEADLOW = [new V(0, -0.62, 0.2), new V(0, -0.6, 1.2), new V(0, -0.6, 2.2), new V(0, -0.56, 2.78)], _hq = new V();
  const _cw = new V(), _cl2 = new V(), _bw = new V(), _tw = new V(), _to = new V(), _ch = new V(), _n2 = new V(), _hd = new V(), _hh = new V();
  const cineUI = (on) => {
    if (on) {
      if (!document.getElementById('dgCineCss')) { const st = document.createElement('style'); st.id = 'dgCineCss';
        st.textContent = '#dgCine{position:fixed;inset:0;pointer-events:none;z-index:12}#dgCine .dgBar{position:absolute;left:0;right:0;height:0;background:#000;transition:height .5s ease}#dgCine .dgT{top:0}' +
          '#dgCine .dgB{bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding-bottom:env(safe-area-inset-bottom)}#dgCine.on .dgBar{height:max(58px,13vh)}' +
          '#dgCine .dgSub{color:#ffe4b8;font-size:clamp(15px,2.5vw,26px);text-align:center;padding:0 6vw;opacity:0;transition:opacity .6s;text-shadow:0 0 14px rgba(255,140,40,.6);line-height:1.45}#dgCine .dgSub.on{opacity:1}' +
          '#dgCine .dgSkip{color:rgba(255,255,255,.45);font-size:clamp(12px,1.1vw,18px);letter-spacing:0}';
        document.head.appendChild(st); }
      const d = document.createElement('div'); d.id = 'dgCine'; d.dir = 'rtl'; d.innerHTML = '<div class="dgBar dgT"></div><div class="dgBar dgB"><div class="dgSub"></div><div class="dgSkip"></div></div>';
      d.querySelector('.dgSkip').textContent = 'اضغط أي زر للتخطّي'; document.body.appendChild(d); requestAnimationFrame(() => d.classList.add('on')); CS.ui = d;
    } else if (CS.ui) { const d = CS.ui; CS.ui = null; d.classList.remove('on'); setTimeout(() => d.remove(), 520); }
  };
  const sub = (txt) => { if (!CS.ui) return; const e = CS.ui.querySelector('.dgSub'); e.classList.remove('on'); void e.offsetWidth; e.textContent = txt; e.classList.add('on'); };
  const onSkip = (e) => { if (e && e.key === 'Escape') return; const G = window.__G; if (e && G && G.clock && G.clock.paused) return; if (CS.on && CS.t > 0.8) CS.skip = true; };
  /* لو طلع من العالم وسط المشهد: نشيل الشريط والمستمعين */
  (L.onDispose || (L.onDispose = [])).push(() => { CS.on = false; removeEventListener('pointerdown', onSkip, true); removeEventListener('keydown', onSkip, true); if (CS.ui) { CS.ui.remove(); CS.ui = null; } });
  const giveShards = () => {
    if (CS.gave) return; CS.gave = true;
    X.sh(9, NEST.x - 2.6, floor + 1, NEST.z - 8.5); X.sh(10, NEST.x + 2.6, floor + 1, NEST.z - 8.5);
    emit(NEST.clone().setY(floor + 3), { color: 0xffd27a, count: 60, speed: 6, life: 1.2, size: 0.4, grav: -1 });
    exit.setActive(true); B.gateOn = true; L.complete = true; L.shake(0.4); if (L.sfx) L.sfx('win');
    if (!B.fireHits) L.onStar && L.onStar(2);
  };
  const tame = () => {
    B.tame = true; B.st = 'tame'; B.t = 0; clearAttacks(); B.fight = false; B.restT = -1;
    const p = P(), a = p ? Math.atan2(p.pos.x - NEST.x, p.pos.z - NEST.z) : Math.PI;
    Object.assign(CS, { on: true, t: 0, shot: 0, cut: true, walk: false, reachW: 0, bow: 0, padj: 0, flow: -1, closeE: 0, skip: false, gave: false, rel: false, touchT: -1, sub1: false, heart: 0 });
    CS.yaw = Math.PI + clamp(angDiff(Math.PI, a), -0.55, 0.55); /* يواجه الساحة (مو البوابة اللي وراه) وصوب البطل شوي */
    CS.F.set(Math.sin(CS.yaw), 0, Math.cos(CS.yaw)); CS.Rt.set(CS.F.z, 0, -CS.F.x);
    CS.side = p && (p.pos.x - NEST.x) * CS.Rt.x + (p.pos.z - NEST.z) * CS.Rt.z < 0 ? -1 : 1; /* البطل يوقف على جنب راسه (جهته هو) */
    CS.ang = Math.atan2(CS.F.x - CS.Rt.x * CS.side * 1.1, CS.F.z - CS.Rt.z * CS.side * 1.1);
    L.cine = true; L.camFn = cineCam; L.cineIn = cineIn; L.reach = cineReach;
    cineUI(true); roar(0.5); snd((s) => s.tone(98, 92, 3.5, 'sine', 0.05));
    addEventListener('pointerdown', onSkip, true); addEventListener('keydown', onSkip, true);
  };
  const endCine = (skipped) => {
    if (!CS.on) return; CS.on = false; CS.walk = false;
    removeEventListener('pointerdown', onSkip, true); removeEventListener('keydown', onSkip, true);
    giveShards(); cineUI(false); orb.visible = false; CS.flow = -1; CS.closeE = 0;
    L.cine = false; L.cineIn = null; L.reach = null; CS.rel = true; B.restT = 0;
    L.say(skipped ? '🐉 «الشظايا أمانة عندك، يا حامل الوصل.» ✨ البوابة بين العوالم انفتحت!' : '✨ البوابة بين العوالم انفتحت! خذ الشظايا وادخل.');
  };
  /* البطل يمشي بنفسه لقدّام راسه (مدخل اللعب مقفول وقت المشهد — main.js level.cine) */
  const cineIn = (any) => {
    if (any) onSkip(); if (!CS.walk) return null; const p = P(); if (!p) return null;
    const dx = CS.S.x - p.pos.x, dz = CS.S.z - p.pos.z, d = Math.hypot(dx, dz); if (d < 0.1) { CS.walk = false; return null; }
    const m = Math.min(0.34, d * 0.7); return { mx: (dx / d) * m, mz: (dz / d) * m, iy: m };
  };
  /* كف البطل (اليد اللي جهة الراس) على جبين الحارس — فوق عينه */
  const cineReach = () => (CS.reachW > 0.001 ? { side: CS.side > 0 ? 'L' : 'R', p: _tw.clone().addScaledVector(_to, 0.05), w: CS.reachW } : null);
  const cineCam = (dt, camera, cam) => {
    const p = P(); if (!p) return false;
    if (CS.rel) { CS.rel = false; L.camFn = null; cam.yaw = p.yaw; cam.pitch = 0.3; cam.target.set(p.pos.x, p.pos.y + 1.5, p.pos.z); return false; } /* نرجّع الكاميرا ورا البطل */
    if (!CS.on || (window.__G && window.__G.vr && window.__G.vr.on)) return false; /* 🥽 بالنظارة ما نحرّك الكاميرا غصب */
    const t = CS.t, F = CS.F, Rt = CS.Rt, up = _ch.set(0, 1, 0), want = _cw, look = _cl2;
    const sd = CS.side, nar = camera.aspect < 1 ? 1.75 : 1; /* 📱 الجوال الطولي: نبعد الكاميرا عشان يبان كله */
    if (CS.shot === 0) { const a = CS.ang + sd * t * 0.17, c = D.root.position; want.set(c.x + Math.sin(a) * 11 * nar, floor + 3.2 + t * 0.25 + (nar - 1) * 2, c.z + Math.cos(a) * 11 * nar); look.copy(c).addScaledVector(F, 1.6).setY(floor + 2.8 - CS.bow * 1.0); }
    else if (CS.shot === 1) { look.copy(p.pos).lerp(_tw, 0.5).setY(floor + 1.25); want.copy(look).addScaledVector(Rt, sd * 5.2 * nar).addScaledVector(F, 3.4 * nar).addScaledVector(up, 0.6 * nar); }
    else if (CS.shot === 2) { const k = Math.min(1, (t - CS.t2) / 3); look.copy(_tw).addScaledVector(F, 0.3).addScaledVector(up, -0.1); want.copy(_hh).addScaledVector(Rt, sd * (1.45 + k * 0.25) * nar).addScaledVector(F, -1.05 * nar).addScaledVector(up, 0.3 + k * 0.1); } /* من ورا كتف البطل: نشوف كفّه على جبينه وعينه تتسكّر */
    else { const k = Math.min(1, (t - CS.t3) / 1.4); want.copy(p.pos).addScaledVector(F, (4.5 + k * 2.5) * nar).addScaledVector(Rt, sd * (2.5 + k) * nar).setY(floor + 2.2 + k * 2.2 * nar); look.copy(p.pos).setY(floor + 1.2).lerp(_hd.set(0, floor + 5, NEST.z + 6), 0.35 + k * 0.2); }
    if (CS.cut) { CS.cp.copy(want); CS.cl.copy(look); CS.cut = false; } else { CS.cp.lerp(want, 1 - Math.exp(-dt * 2.6)); CS.cl.lerp(look, 1 - Math.exp(-dt * 3.5)); }
    camera.position.copy(CS.cp); camera.lookAt(CS.cl); cam.target.set(p.pos.x, p.pos.y + 1.5, p.pos.z);
    return true;
  };
  const flowPt = (k, out) => { /* مسار النور: الصدر ← الرقبة ← الراس ← الجبين ← الكف */
    const pts = [_ch, _n2, _hd, _tw]; const f = clamp(k, 0, 1) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)); return out.copy(pts[i]).lerp(pts[i + 1], f - i);
  };
  const cineTick = (dt) => {
    const p = P(); if (!p) return; CS.t += dt; p.inv = Math.max(p.inv || 0, 2); /* ما فيه ضرر وقت المشهد */
    if (CS.skip) return endCine(true);
    const t = CS.t;
    D.bones.chest.getWorldPosition(_ch); _ch.y -= 0.6; D.bones.n2.getWorldPosition(_n2); D.bones.head.getWorldPosition(_hd); D.brow.getWorldPosition(_bw);
    D.bones.head.localToWorld(_tw.set(CS.side * 0.38, 0.36, 0.62)); D.bones.head.localToWorld(_to.set(CS.side * 1.3, 0.75, 0.62)).sub(_tw).normalize(); _hh.copy(p.pos).setY(p.pos.y + 1.45);
    if (!CS.sub1 && t > 0.7) { CS.sub1 = true; sub(LINES[0]); }
    if (CS.shot === 0 && t >= 3.0) { /* قطع: البطل واقف قدّام راسه بمسافة، ويمشي له */
      CS.shot = 1; CS.cut = true; CS.S.copy(_tw).addScaledVector(CS.Rt, CS.side * 0.42).addScaledVector(CS.F, -0.06).setY(floor);
      const st = CS.S.clone().addScaledVector(CS.F, 2.6).addScaledVector(CS.Rt, CS.side * 1.4); if (p.pos.distanceTo(st) > 0.5) { p.pos.copy(st); p.vel.set(0, 0, 0); }
      p.yaw = Math.atan2(CS.S.x - p.pos.x, CS.S.z - p.pos.z); CS.walk = true;
    }
    if (CS.shot === 1 && (!CS.walk || t >= 5.8)) { CS.shot = 2; CS.cut = true; CS.t2 = t; CS.walk = false; if (Math.hypot(p.pos.x - CS.S.x, p.pos.z - CS.S.z) > 0.25) { p.pos.x = CS.S.x; p.pos.z = CS.S.z; } }
    if (CS.shot >= 1 && !CS.walk) { p.vel.x *= 0.5; p.vel.z *= 0.5; p.yaw += angDiff(p.yaw, Math.atan2(_tw.x - p.pos.x, _tw.z - p.pos.z)) * kf(0.15, dt); }
    if (CS.shot === 2) {
      const k = t - CS.t2; CS.reachW = clamp((k - 0.15) / 0.55, 0, 1); CS.reachW = CS.reachW * CS.reachW * (3 - 2 * CS.reachW);
      if (k > 0.7 && CS.touchT < 0) { CS.touchT = t; CS.flow = 0; sub(LINES[1]); L.shake(0.12); snd((s) => { s.tone(392, 392, 1.6, 'sine', 0.05); s.tone(587, 587, 1.8, 'sine', 0.035, 0.12); s.tone(784, 784, 2, 'sine', 0.025, 0.25); }); emit(_tw, { color: 0xffe6a0, count: 24, speed: 2.5, life: 0.8, size: 0.25, grav: -0.5 }); }
      if (CS.flow >= 0) {
        CS.flow = Math.min(1.2, CS.flow + dt / 1.5); orb.visible = CS.flow < 1; flowPt(CS.flow, orb.position); orb.material.opacity = 0.9 * Math.min(1, CS.flow * 4); orb.scale.setScalar(1.4 + Math.sin(t * 9) * 0.25);
        if (Math.random() < dt * 40) emit(orb.position, { color: 0xffd98a, count: 1, speed: 0.8, life: 0.7, size: 0.22, grav: -0.6 });
        if (CS.flow >= 1 && !CS.burst) { CS.burst = true; emit(_tw.clone().addScaledVector(_to, 0.3), { color: 0xffe6a0, count: 70, speed: 5, life: 1.1, size: 0.35, grav: -1 }); snd((s) => s.tone(1175, 1175, 1.2, 'sine', 0.04)); }
      }
      CS.closeE += ((CS.touchT >= 0 && CS.flow < 1.1 ? 1 : 0) - CS.closeE) * kf(0.12, dt);
      CS.heart += ((CS.touchT >= 0 ? 1.2 : 0.2) - CS.heart) * kf(0.06, dt);
      if (k > 3.0) { CS.shot = 3; CS.cut = true; CS.t3 = t; giveShards(); }
    }
    if (CS.shot === 3) { CS.reachW += (0 - CS.reachW) * kf(0.1, dt); CS.closeE += (0 - CS.closeE) * kf(0.1, dt); CS.heart += (0.3 - CS.heart) * kf(0.05, dt); if (t - CS.t3 > 1.5) endCine(false); }
    /* الانحناءة: يبدأ بعد زفرة قصيرة، وجبهته تنزل لين مستوى كف البطل (نضبط ميل الرقبة شوي شوي) */
    CS.bow += ((t > 0.8 ? 1 : 0) - CS.bow) * kf(0.035, dt);
    if (CS.bow > 0.5) CS.padj = clamp(CS.padj + clamp((_tw.y - (floor + 1.42)) * 1.4, -0.7, 0.7) * dt * CS.bow, -0.6, 1.1);
    /* الفك والخشم ما يدخلون بالأرض: لو نزلوا تحت الأرضية نرفع الراس بسرعة */
    let lo = 99; for (const q of HEADLOW) lo = Math.min(lo, D.bones.head.localToWorld(_hq.copy(q)).y);
    if (lo < floor + 0.12) CS.padj = Math.max(-0.6, CS.padj - (floor + 0.12 - lo) * 6 * dt);
  };
  /* بعد المشهد يرتاح شوي، وبعدين يطير بهدوء ويدور فوق العرش (يحرس البوابة) — ما يسد طريقك */
  const restTick = (dt) => { if (B.restT < 0) return; B.restT += dt; if (B.restT > 3.2 && B.st === 'tame') { B.restT = -1; takeOff(true); } };

  /* --- التحديث كل فريم --- */
  const tmp = new V(), tmp2 = new V(), mouth = new V();
  let fireAcc = 0;
  L.anim.push((dt, t) => {
    if (dt <= 0) return; const p = P(); if (!p) return; B.t += dt;
    if (CS.on) cineTick(dt); restTick(dt);
    B.tRear = 0; B.tThroat = 0; let fireOn = false;
    const pp = p.pos, inArena = Math.hypot(pp.x - AR.c.x, pp.z - AR.c.z) < AR.r + 1.5 && pp.y > floor - 1.5 && pp.y < floor + 8;
    /* بداية المعركة */
    if (!B.fight && !B.tame && inArena && !L.calm) {
      B.fight = true; B.queue = []; roar(1.2); L.shake(0.3);
      if (B.st === 'roam') { B.st = 'circle'; B.t = 0; B.a = angOf(B.pos); }
      L.guide && L.guide({ id: 'w18_boss', ico: '🐉', title: '«الحارس الأخير»', short: '🔴 خط أحمر = نار بعد ثانية • دوائر = حمم • لما ينزل اضربه ⚔️',
        lines: ['يرسم خط أحمر بالأرض… وبعد ثانية يحرقه بالنار — اطلع من الخط!', 'الدوائر الحمرا = حمم طايحة. لا توقف فيها.', 'لما ينزل على عشّه: هذي فرصتك! اضربه ⚔️', 'انتبه للدائرة حوله (ذيله — تقدر تقفز فوقها) والمثلث قدّامه (ناره).'] });
    }
    /* طاح اللاعب/مات وهو يقاتل: نعدّ المحاولات ونعرض مساعدة بعد ٣ (اختيارية) */
    if (B.fight && !inArena && (p.hp <= 0 || pp.y < floor - 6 || Math.hypot(pp.x - AR.c.x, pp.z - AR.c.z) > AR.r + 10)) {
      B.fight = false; clearAttacks(); B.fails++; if (B.st === 'ground') takeOff(); else if (B.st !== 'takeoff' && B.st !== 'land') { B.st = 'circle'; B.a = angOf(B.pos); }
      if (B.fails >= 3 && !B.assist) setTimeout(() => !L.dead && L.guide && L.guide({ id: 'w18_assist', ico: '💛', title: 'تبي مساعدة؟', short: '💛 تقدر تخفّف قتال الحارس من هنا',
        lines: ['الحارس صعب، وهذا طبيعي.', 'تبي نخلّي التحذير أطول، وينزل لعشّه أكثر، وضربتك عليه أقوى؟'], act: { label: '💛 خفّفها علي', fn: () => { B.assist = true; B.queue = []; L.say('💛 تمام — التحذير صار أطول والحارس ينزل أكثر. تقدر!'); } } }), 900);
    }
    /* --- الطيران --- */
    B.prev.copy(B.pos);
    if (B.st === 'roam') {
      B.a += dt * B.speed / 68; tmp.set(Math.sin(B.a) * 52, 30 + Math.sin(B.a * 3) * 5, 70 + Math.cos(B.a) * 78);
      B.pos.lerp(tmp, kf(0.04, dt)); if ((B.roarT -= dt) < 0) { B.roarT = L.calm ? 70 + rnd() * 60 : 14 + rnd() * 10; if (B.pos.distanceTo(pp) < 90) roar(L.calm ? 0.1 : 0.45); }
    } else if (B.st === 'circle') {
      B.a += dt * B.speed / RAD; circlePos(B.a, tmp); B.pos.lerp(tmp, kf(0.05, dt)); B.speed += (DRAGON.circleSpeed - B.speed) * kf(0.03, dt);
      if (B.fight && !B.raining && B.t > (B.assist ? 3.5 : B.phase >= 3 ? 1.6 : 2.3)) nextAct();
    } else if (B.path) {
      if (B.st === 'land') B.speed += ((B.s > B.path.len - 14 ? 5 : 12) - B.speed) * kf(0.06, dt);
      if (B.st === 'takeoff') B.speed += (14 - B.speed) * kf(0.03, dt);
      B.s += B.speed * dt; pathAt(B.path, B.s, B.pos);
      if (B.s >= B.path.len) {
        if (B.st === 'land') { B.st = 'ground'; B.t = 0; B.landHits = 0; B.gAtkT = 1.2; B.path = null; L.shake(0.55); if (L.sfx) L.sfx('slam');
          emit(NEST.clone().setY(floor + 0.4), { color: 0xd9b89a, count: 50, speed: 8, flat: true, life: 1, size: 0.8, grav: 0 });
          const R = RINGS[4]; if (R.on) { if (Math.hypot(pp.x - NEST.x, pp.z - NEST.z) < DRAGON.landR && pp.y - floor < 1.2) p.damage(1, NEST); offRing(R); } }
        else { B.path = null; B.st = 'circle'; B.t = 0; B.a = angOf(B.pos); }
      }
    } else if (B.st === 'ground' || B.st === 'tame') {
      B.drop = B.st === 'tame' ? Math.min(0.55, B.t * 0.3) : 0; B.pos.set(NEST.x, floor + FOOT_H * SC - B.drop, NEST.z);
    }
    /* الاتجاه من السرعة (والميلان مع اللفة) */
    const vx = (B.pos.x - B.prev.x) / dt, vy = (B.pos.y - B.prev.y) / dt, vz = (B.pos.z - B.prev.z) / dt, hs = Math.hypot(vx, vz);
    const grounded = B.st === 'ground' || B.st === 'tame';
    if (grounded) {
      const ty = B.st === 'tame' ? (CS.on ? CS.yaw : Math.atan2(pp.x - B.pos.x, pp.z - B.pos.z)) : B.gAtk && B.gAtk.k !== 'sweep' ? B.groundYaw : Math.atan2(pp.x - B.pos.x, pp.z - B.pos.z);
      if (!(B.gAtk && B.gAtk.lock)) B.groundYaw += clamp(angDiff(B.groundYaw, ty), -0.9 * dt, 0.9 * dt);
      B.yaw = B.groundYaw + (B.spin || 0); B.yawRate = 0;
    } else if (hs > 1) { const ty = Math.atan2(vx, vz), d = angDiff(B.yaw, ty) * kf(0.12, dt); B.yaw += d; B.yawRate += (d / dt - B.yawRate) * kf(0.1, dt); B.groundYaw = B.yaw; }
    if (hs > 0.5 || Math.abs(vy) > 0.5) B.dir.set(vx, vy, vz).normalize();
    const tPitch = grounded ? 0 : clamp(-Math.atan2(vy, Math.max(hs, 1)) * 0.45, -0.45, 0.45) * (B.st === 'land' && B.path && B.s > B.path.len - 16 ? 0.2 : 1);
    B.pitch += (tPitch - B.pitch) * kf(0.08, dt);
    const tRoll = grounded ? 0 : clamp(-B.yawRate * 0.9, -0.65, 0.65); B.roll += (tRoll - B.roll) * kf(0.06, dt);
    D.root.position.copy(B.pos); D.root.rotation.set(B.pitch, B.yaw, B.roll, 'YXZ');
    /* الراس يطالع البطل */
    tmp.copy(pp).setY(pp.y + 1); D.root.updateMatrixWorld(); const lp = D.root.worldToLocal(tmp.clone());
    const hy = Math.atan2(lp.x, lp.z - 4), hp2 = Math.atan2(-(lp.y - 2.5), Math.hypot(lp.x, lp.z - 4));
    B.hy = (B.hy || 0) + (clamp(hy, -1.2, 1.2) - (B.hy || 0)) * kf(0.06, dt); B.hp2 = (B.hp2 || 0) + (clamp(hp2, -0.6, 1.0) - (B.hp2 || 0)) * kf(0.06, dt);
    /* --- الحركة الإجرائية --- */
    let flap = 0.75, rate = 0.9, fold = 0, legs = 0, jaw = 0, crouch = 0;
    if (!grounded) { const climb = clamp(vy / 6, -1, 1); flap = clamp(0.55 + climb * 0.4 - (hs > 14 ? 0.15 : 0), 0.15, 1); rate = 0.75 + flap * 0.35; if (B.st === 'land' || B.st === 'takeoff') { flap = 1; rate = 1.35; legs = B.st === 'land' ? clamp((B.s - (B.path ? B.path.len - 18 : 0)) / 10, 0, 1) : clamp(1 - B.t, 0, 1); } }
    else { fold = B.st === 'tame' ? 0.62 : 0.85; legs = 1; flap = B.st === 'tame' ? 0.05 : 0.08; rate = 0.5; }
    /* --- خط النار --- */
    const Ln = A.line;
    if (Ln && B.st === 'pass') {
      const remain = Ln.sA - B.s, wt = warnT();
      if (Ln.warn < 0 && remain <= wt * B.speed + 2) { Ln.warn = 0; strip.visible = true; stripM.uniforms.mode.value = 0; roar(0.9); intake(); }
      if (Ln.warn >= 0) Ln.warn += dt;
      D.mouth.getWorldPosition(mouth);
      const prog = (mouth.x - Ln.A.x) * Ln.dir.x + (mouth.z - Ln.A.z) * Ln.dir.z;
      if (Ln.warn >= 0 && !Ln.fire) { const k = clamp(Ln.warn / wt, 0, 1); stripM.uniforms.warn.value = k; jaw = 0.12 + k * 0.18; B.tRear = Math.min(1, k * 2.2); B.tThroat = k; smoke(dt, k); if (Ln.warn >= wt && prog > -6) { Ln.fire = true; Ln.front = Math.max(0, prog + 4); stripM.uniforms.mode.value = 1; breathSnd(); } }
      if (Ln.fire && !Ln.done) {
        jaw = 1; B.tThroat = 1; Ln.front = Math.min(DRAGON.lineLen, Math.max(Ln.front, prog + 4)); const tail = Ln.front - DRAGON.fireTail + (Ln.front >= DRAGON.lineLen ? (Ln.endT = (Ln.endT || 0) + dt) * B.speed : 0);
        stripM.uniforms.front.value = Ln.front; stripM.uniforms.tail.value = Math.max(0, tail);
        if (tail >= DRAGON.lineLen) { Ln.done = true; strip.visible = false; }
        if (Ln.front < DRAGON.lineLen) { fireOn = true; fireTo.set(Ln.A.x + Ln.dir.x * Ln.front, floor + 0.2, Ln.A.z + Ln.dir.z * Ln.front); fire.aim(mouth, fireTo, 0.15); }
        /* نار من الفم للأرض + لهب على الخط */
        fireAcc += dt * 140; const gx = Ln.A.x + Ln.dir.x * Ln.front, gz = Ln.A.z + Ln.dir.z * Ln.front;
        while (fireAcc > 1) { fireAcc--; const u = Math.max(0, tail) + rnd() * (Ln.front - Math.max(0, tail)), w = (rnd() - 0.5) * DRAGON.fireHalfW * 1.6;
          if (rnd() < 0.4 && Ln.front < DRAGON.lineLen) emit(mouth, { color: rnd() > 0.5 ? 0xffd27a : 0xff7a1a, count: 1, speed: 2, life: 0.45, size: 0.9, grav: 0, drag: 0.5, vel: tmp2.set((gx - mouth.x) * 2.2, (floor - mouth.y) * 2.2, (gz - mouth.z) * 2.2) });
          else emit(tmp2.set(Ln.A.x + Ln.dir.x * u - Ln.dir.z * w, floor + 0.2, Ln.A.z + Ln.dir.z * u + Ln.dir.x * w), { color: rnd() > 0.45 ? 0xff6a1a : 0xffc04a, count: 1, speed: 1.5, up: 1, life: 0.7, size: 0.8, grav: -4 }); }
        /* الضرر: داخل الجزء المشتعل من الخط وقريب منه */
        const ux = pp.x - Ln.A.x, uz = pp.z - Ln.A.z, u = ux * Ln.dir.x + uz * Ln.dir.z, w = Math.abs(ux * Ln.dir.z - uz * Ln.dir.x);
        if (u >= Math.max(0, tail) && u <= Ln.front && w < DRAGON.fireHalfW && pp.y - floor < 2.8 && p.hp > 0) { if (p.damage(1, tmp2.set(pp.x - Ln.dir.z * Math.sign(ux * Ln.dir.z - uz * Ln.dir.x || 1), pp.y, pp.z + Ln.dir.x * Math.sign(ux * Ln.dir.z - uz * Ln.dir.x || 1)))) B.fireHits++; }
      }
    }
    if (Ln && B.st !== 'pass' && !Ln.done) { A.line = null; strip.visible = false; }
    if (strip.visible) stripM.uniforms.t.value = t;
    /* --- الحمم --- */
    if (B.rain) {
      let left = 0;
      for (const r of B.rain) {
        if (r.done) continue; left++; r.t += dt; const wt = B.assist ? DRAGON.warnAssist : DRAGON.rainWarn;
        if (r.t >= 0 && !r.from) { r.from = new V(); D.mouth.getWorldPosition(r.from); r.R.glob.visible = true; snd((s) => s.tone(300, 120, 0.5, 'triangle', 0.05)); }
        if (r.t >= 0) {
          const k = clamp(r.t / wt, 0, 1); setRing(r.R, r.x, r.z, DRAGON.rainR, k); r.R.o.material.opacity = 0.55 + 0.4 * Math.sin(t * 18); r.R.f.material.opacity = 0.18 + 0.25 * k;
          r.R.glob.position.set(r.from.x + (r.x - r.from.x) * k, r.from.y + (floor + 0.3 - r.from.y) * k + Math.sin(k * Math.PI) * 6, r.from.z + (r.z - r.from.z) * k);
          if (k >= 1) { r.done = true; offRing(r.R); L.shake(0.25); emit(new V(r.x, floor + 0.3, r.z), { color: 0xff7a1a, count: 36, speed: 7, life: 0.7, size: 0.5, grav: 6 }); emit(new V(r.x, floor + 0.2, r.z), { color: 0x553322, count: 14, speed: 3, up: 1, life: 1.4, size: 0.9, grav: -0.5 });
            if (Math.hypot(pp.x - r.x, pp.z - r.z) < DRAGON.rainR && pp.y - floor < 2 && p.hp > 0) { if (p.damage(1, new V(r.x, pp.y, r.z + 0.01))) B.fireHits++; } }
        }
      }
      if (!left) { B.rain = null; B.raining = false; B.t = 0; }
    }
    /* --- تحذير النزول على العش --- */
    if (B.st === 'land' && B.path && !B.landWarned && (B.path.len - B.s) / Math.max(4, B.speed) <= warnT() + 0.2) { B.landWarned = true; B.landK = 0; }
    if (B.st === 'land' && B.landWarned) { B.landK += dt; const R = RINGS[4]; setRing(R, NEST.x, NEST.z, DRAGON.landR, clamp(B.landK / warnT(), 0, 1)); R.o.material.opacity = 0.5 + 0.4 * Math.sin(t * 16); R.f.material.opacity = 0.2; }
    /* --- على العش: ضربة الذيل (دائرة) أو نار قدّامه (مثلث) --- */
    if (B.st === 'ground' && !B.tame) {
      const d = Math.hypot(pp.x - B.pos.x, pp.z - B.pos.z);
      if (!B.gAtk) { B.gAtkT -= dt; if (B.gAtkT <= 0 && B.fight) { B.gAtk = d < DRAGON.sweepR + 0.5 ? { k: 'sweep', t: 0, lock: true } : { k: 'cone', t: 0, lock: true, yaw: B.groundYaw }; roar(0.5); } }
      else {
        const g = B.gAtk, wt = warnT(); g.t += dt;
        if (g.k === 'sweep') {
          const R = RINGS[4], k = clamp(g.t / wt, 0, 1); if (g.t < wt) { setRing(R, B.pos.x, B.pos.z, DRAGON.sweepR, k); R.o.material.opacity = 0.5 + 0.4 * Math.sin(t * 16); R.f.material.opacity = 0.16 + 0.2 * k; }
          else { offRing(R); const st = (g.t - wt) / 0.7; B.spin = Math.min(1, st) * Math.PI * 2; if (!g.hit && st > 0.2) { g.hit = true; emit(B.pos.clone().setY(floor + 0.3), { color: 0xd9b89a, count: 50, speed: 10, flat: true, life: 0.7, size: 0.6, grav: 0 }); snd((s) => s.noise(0.5, 300, 0.6, 0.1, 'lowpass')); }
            if (st > 0.2 && st < 0.55 && d < DRAGON.sweepR && pp.y - floor < 0.95 && p.hp > 0) p.damage(1, B.pos);
            if (st >= 1) { B.spin = 0; B.gAtk = null; B.gAtkT = 2.0; } }
        } else {
          const k = clamp(g.t / wt, 0, 1); cone.position.set(B.pos.x, floor + 0.07, B.pos.z); coneF.position.copy(cone.position); cone.rotation.y = coneF.rotation.y = g.yaw;
          if (g.t < wt) { cone.visible = coneF.visible = true; cone.scale.setScalar(DRAGON.coneLen); coneF.scale.setScalar(Math.max(0.01, DRAGON.coneLen * k)); cone.material.opacity = 0.18 + 0.12 * Math.sin(t * 16); coneF.material.opacity = 0.22 + 0.2 * k; jaw = 0.12 + k * 0.2; B.tRear = Math.min(1, k * 2.2); B.tThroat = k; smoke(dt, k); if (!g.in) { g.in = true; intake(); } }
          else { cone.visible = coneF.visible = false; jaw = 1; B.tThroat = 1; if (!g.snd) { g.snd = true; breathSnd(); }
            if (g.t < wt + 0.95) { fireOn = true; D.mouth.getWorldPosition(fireAt); fireTo.set(B.pos.x + Math.sin(g.yaw) * DRAGON.coneLen * 0.85, floor + 0.3, B.pos.z + Math.cos(g.yaw) * DRAGON.coneLen * 0.85); fire.aim(fireAt, fireTo, 0.4); }
            D.mouth.getWorldPosition(mouth); fireAcc += dt * 160;
            while (fireAcc > 1) { fireAcc--; const a = g.yaw + (rnd() - 0.5) * coneHalf * 1.8, sp = 13 + rnd() * 6; emit(mouth, { color: rnd() > 0.5 ? 0xffd27a : 0xff6a1a, count: 1, speed: 1.5, life: 0.75, size: 0.9, grav: -1, drag: 0.4, vel: tmp2.set(Math.sin(a) * sp, -2.5, Math.cos(a) * sp) }); }
            const ad = Math.abs(angDiff(g.yaw, Math.atan2(pp.x - B.pos.x, pp.z - B.pos.z)));
            if (ad < coneHalf * 0.92 && d < DRAGON.coneLen - 0.5 && pp.y - floor < 2.5 && p.hp > 0) { if (p.damage(1, B.pos)) B.fireHits++; }
            if (g.t > wt + 1.0) { B.gAtk = null; B.gAtkT = 2.2; } }
        }
      }
      /* ما تقدر تمشي داخل جسمه */
      for (let i = 0; i < 3; i++) { const dx = pp.x - HP[i].x, dz = pp.z - HP[i].z, dd = Math.hypot(dx, dz), rr = HR[i] + 0.35; if (dd < rr && dd > 1e-3 && pp.y - floor < 3) { pp.x += (dx / dd) * (rr - dd); pp.z += (dz / dd) * (rr - dd); } }
      if (B.landHits >= 8 || (!B.gAtk && (B.t > (B.assist ? DRAGON.groundT + 3 : DRAGON.groundT) || !B.fight))) { B.spin = 0; clearAttacks(); takeOff(); }
    }
    /* بعد الثقة: جسمه (الصدر والورك) يدفّك بهدوء — ما تمشي من داخله */
    if (B.st === 'tame' && !CS.on) for (const i of [0, 2]) { const dx = pp.x - HP[i].x, dz = pp.z - HP[i].z, dd = Math.hypot(dx, dz), rr = HR[i] + 0.35; if (dd < rr && dd > 1e-3 && pp.y - floor < 3) { const k = (rr - dd) * kf(0.25, dt); pp.x += (dx / dd) * k; pp.z += (dz / dd) * k; } }
    if (B.gust > 0) { B.gust -= dt; const dx = pp.x - NEST.x, dz = pp.z - NEST.z, dd = Math.hypot(dx, dz) || 1; if (dd < 10) { pp.x += (dx / dd) * 3.5 * dt; pp.z += (dz / dd) * 3.5 * dt; } }
    /* سحب الراس لورا وتوهّج الحلق (التنبيه قبل النار) — يرجع بسرعة لحظة النار */
    B.rear = (B.rear || 0) + (B.tRear - (B.rear || 0)) * kf(B.tRear > (B.rear || 0) ? 0.06 : 0.22, dt); B.throat = (B.throat || 0) + (B.tThroat - (B.throat || 0)) * kf(0.15, dt);
    if (fireOn && !fire.on) fire.start(); if (!fireOn && fire.on) fire.stop(); fire.tick(dt, t);
    /* وضعية الثقة: تنعّم (ما تنط لما يخلص المشهد) */
    if (B.st === 'tame') { const T = B.tp || (B.tp = { bow: 0, pitch: B.hp2 || 0, yaw: 0 }), k = kf(CS.on ? 0.2 : 0.025, dt);
      T.bow += ((CS.on ? CS.bow : 0.45) - T.bow) * k; T.pitch += ((CS.on ? CS.padj : 0.2) - T.pitch) * k; T.yaw += ((CS.on ? 0 : B.hy * 0.5) - T.yaw) * k; }
    const tameP = B.st === 'tame' ? { bow: B.tp.bow, pitch: B.tp.pitch, yaw: B.tp.yaw, closeEyes: CS.closeE, throat: Math.max(0, Math.min(1, CS.flow)), heart: CS.heart, jaw: CS.on && CS.t < 1.2 ? 0.25 * Math.sin(Math.min(1, CS.t / 1.2) * Math.PI) : 0 } : null;
    if (B.st === 'tame' && CS.flow >= 0) D.u.uThroatC.value.setHex(0xffd27a); else D.u.uThroatC.value.setHex(0xff7a1a);
    const aimY = B.gAtk && B.gAtk.k === 'cone' ? 0 : B.hy, aimP = (fireOn || B.tRear > 0) && !grounded ? 0.55 : B.gAtk && B.gAtk.k === 'cone' ? 0.3 : B.hp2;
    D.pose(dt, { flap, rate, fold, legs, jaw, yaw: aimY, pitch: aimP, sway: grounded ? 0.12 : 0.22, tailYaw: B.spin ? Math.sin(B.spin) * 2 : 0, plant: grounded ? (B.drop || 0) / SC : undefined, rear: B.rear, throat: B.throat, ...(tameP || {}) });
    if (CS.on) D.root.updateMatrixWorld(true);
    /* نقاط الضرب على الجسم */
    for (let i = 0; i < 3; i++) HP[i].copy(LOC[i]).applyMatrix4(D.root.matrixWorld);
    /* ألوان: وميض الضربة، وبعد الثقة عيون ذهبية هادية */
    B.flash = Math.max(0, B.flash - dt); D.bodyM.emissive.setHex(B.flash > 0 ? 0xffffff : 0x000000); D.bodyM.emissiveIntensity = B.flash > 0 ? 0.5 : 0;
    if (B.st === 'tame') { D.glowK += (0.55 - D.glowK) * kf(0.02, dt); D.u.uGlowC.value.lerp(_c.setHex(0xffe08a), kf(0.02, dt)); D.eyes.forEach((e) => e.material.color.lerp(_c.setHex(0xfff0b0), kf(0.03, dt))); }
    else D.glowK = grounded ? 1.25 : 1;
    X.gM.uniforms.t.value = t; X.gM.uniforms.on.value += ((B.gateOn ? 1 : 0) - X.gM.uniforms.on.value) * kf(0.02, dt); X.gGlow.material.opacity = 0.18 + X.gM.uniforms.on.value * 0.5;
  });
  L.guardian = { B, D, CS, startPass, startRain, startLand, takeOff, tame, fire }; /* 🧪 للفحص (Playwright) */
  L.onDispose = L.onDispose || []; L.onDispose.push(() => { L.foes = null; L.bossBar = null; });
}
