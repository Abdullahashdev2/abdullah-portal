// «الحضور»: نخلي الشخص الثاني يحسّ إنه موجود فعلاً — وجه حي (عيون ترمش وتلتقي، فم يتحرك مع الصوت)،
// راس يلف مع نظرتك، تنفّس وتحويل وزن، خطوات صغيرة لما تلف بمكانك، هزّة راس وأنت تتكلم،
// إيماءات (تلويح، قلب، ضمّة، مسك يد) بلمس حقيقي (الكفوف توصل لمكانها)، ومخزن تنعيم للشبكة عشان ما يرجّف ولا ينط.
import * as THREE from 'three';
import { mergeGeometries } from '../saeq-albatal/lib/utils/BufferGeometryUtils.js';
import { armIK } from './hero.js';
import { zonePoint, towardOf } from './lounge-touch.js';
import { cleanReal } from './lounge-real.js';

const V3 = THREE.Vector3;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (k, dt) => 1 - Math.exp(-k * dt);
const wrapA = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const lerp = (a, b, k) => a + (b - a) * k;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const _v = new V3(), _v2 = new V3(), _v3 = new V3(), _v4 = new V3(), _hL = new V3(), _hR = new V3();

/* ---------- أيقونات خاصة بالغرفة (نفس أسلوب icons.js: ٦٤، خط currentColor) ---------- */
const IC = {
  heart: '<path d="M32 53S9 39 9 23a11 11 0 0 1 23-5 11 11 0 0 1 23 5c0 16-23 30-23 30z"/>',
  hug: '<circle cx="24" cy="15" r="6"/><circle cx="40" cy="15" r="6"/><path d="M12 54c0-14 5-24 12-26 4 2 6 4 8 8 2-4 4-6 8-8 7 2 12 12 12 26"/><path d="M18 36c6 6 22 6 28 0" opacity=".7"/>',
  kiss: '<path d="M9 32c6-9 13-12 23-6 10-6 17-3 23 6-6 9-13 13-23 13S15 41 9 32z"/><path d="M9 32c8 3 15 4 23 4s15-1 23-4" opacity=".7"/>',
  bed: '<path d="M6 48V16"/><path d="M6 38h52v10"/><path d="M58 38v-6a6 6 0 0 0-6-6H27v12"/><circle cx="16" cy="30" r="5"/>',
  hold: '<circle cx="18" cy="13" r="6"/><circle cx="46" cy="13" r="6"/><path d="M18 22v16M46 22v16M18 38l-6 16M18 38l5 16M46 38l6 16M46 38l-5 16"/><path d="M18 27l14 8 14-8"/>',
  sit: '<circle cx="26" cy="12" r="6"/><path d="M26 20v18h16l4 16"/><path d="M26 28h12"/><path d="M14 30v24M14 44h22" opacity=".6"/>',
  stand: '<circle cx="32" cy="11" r="6"/><path d="M32 19v20M32 39l-7 15M32 39l7 15M20 30l12-6 12 6"/>',
  cam: '<rect x="8" y="18" width="34" height="28" rx="6"/><path d="M42 28l14-8v24l-14-8"/><circle cx="25" cy="32" r="6" opacity=".6"/>',
  camoff: '<rect x="8" y="18" width="34" height="28" rx="6"/><path d="M42 28l14-8v24l-14-8"/><path d="M10 10l44 44"/>',
  lock: '<rect x="14" y="28" width="36" height="26" rx="5"/><path d="M22 28v-7a10 10 0 0 1 20 0v7"/><circle cx="32" cy="40" r="3.5"/><path d="M32 43v5"/>',
  vr: '<path d="M8 24c0-4 3-7 7-7h34c4 0 7 3 7 7v14c0 4-3 7-7 7H40l-4-6h-8l-4 6h-9c-4 0-7-3-7-7z"/><circle cx="21" cy="31" r="5"/><circle cx="43" cy="31" r="5"/>',
  gyro: '<rect x="22" y="10" width="20" height="40" rx="5"/><path d="M29 44h6" /><path d="M12 22c-4 6-4 14 0 20M52 22c4 6 4 14 0 20" opacity=".7"/>',
  smile: '<circle cx="32" cy="32" r="22"/><path d="M22 37c5 6 15 6 20 0"/><path d="M24 25v3M40 25v3"/>',
  laugh: '<circle cx="32" cy="32" r="22"/><path d="M21 26c2-3 6-3 8 0M35 26c2-3 6-3 8 0"/><path d="M20 35h24c-2 9-7 13-12 13s-10-4-12-13z"/>',
  face: '<path d="M32 8c-10 0-17 8-17 19 0 13 8 25 17 25s17-12 17-25C49 16 42 8 32 8z"/><path d="M24 26v3M40 26v3M26 39c4 3 8 3 12 0"/>',
};
export const pic = (n) => '<svg class="ic" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[n] || '') + '</svg>';

/* ---------- شكل الشخص: تسريحة/غطاء راس، ولون الشعر والبشرة ---------- */
export const STYLES = ['short', 'long', 'spiky', 'ghutra', 'hijab'];
export const STYLE_N = { short: 'قصير', long: 'طويل', spiky: 'منفوش', ghutra: 'غترة', hijab: 'حجاب' };
export const HAIR = ['#1f1a17', '#4a3022', '#8a5a34', '#c9a46a', '#e9edf2'];
export const SKIN = ['#f2cfb3', '#e0ad86', '#c48a62', '#9a643f', '#6e452c'];
const cleanHex = (c, list, d) => (typeof c === 'string' && list.includes(c.toLowerCase()) ? c.toLowerCase() : d);
/* وين تنحط اليدين بالضمّة والبوسة (اختياري من «شكلي»). الأصلي «back» = على الظهر، وما يتغير شي إلا إذا اختار غيره */
export const HUG_AT = ['back', 'neck', 'waist'], KISS_AT = ['back', 'face', 'shoulder'];
/* الرفيق الذكي يكمّل اختيارك: تمسك الخصر = يحط يديه حول رقبتك، والعكس */
export const HUG_PAIR = { back: 'back', waist: 'neck', neck: 'waist' }, KISS_PAIR = { back: 'back', face: 'shoulder', shoulder: 'back' };
export const HAND_N = { back: 'على الظهر', neck: 'حول الرقبة', waist: 'على الخصر', face: 'على الوجه', shoulder: 'على الأكتاف' };
export function cleanLook(o) {
  o = o && typeof o === 'object' ? o : {};
  return { hug: HUG_AT.includes(o.hug) ? o.hug : 'back', kis: KISS_AT.includes(o.kis) ? o.kis : 'back', st: STYLES.includes(o.st) ? o.st : 'short', hc: cleanHex(o.hc, HAIR, HAIR[0]), sk: cleanHex(o.sk, SKIN, SKIN[0]), ...cleanReal(o) };
}

/* قطعة ملوّنة بالرؤوس */
const _tv = new THREE.Vector3(), _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color();
function part(geo, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  _m4.compose(new V3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), new V3(sx, sy, sz)); g.applyMatrix4(_m4);
  _c.set(col); const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}
const merge = (parts) => { const g = mergeGeometries(parts); g.computeVertexNormals(); g.computeBoundingSphere(); return g; };

/* الوجه: مركز العين على خط واحد (عشان الجفون المدموجة تدور حول نفس المحور) */
const EYE = { x: 0.05, y: 0.02, z: 0.1237, r: 0.0235 };
const IRIS_D = 0.0145, IRIS_R = 0.0118;
function irisGeo(col) {
  /* كرة صغيرة قطبها لقدّام: البؤبؤ غامق بالنص، القزحية بلونها، وحلقة أغمق على الطرف */
  const g = new THREE.SphereGeometry(IRIS_R, 18, 22); g.rotateX(Math.PI / 2);
  const p = g.attributes.position, n = p.count, a = new Float32Array(n * 3), cI = new THREE.Color(col), cP = new THREE.Color('#080605'), cL = new THREE.Color('#1c120c'), t = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const th = Math.acos(clamp(p.getZ(i) / IRIS_R, -1, 1));
    if (th < 0.34) t.copy(cP); else if (th < 0.46) t.copy(cP).lerp(cI, (th - 0.34) / 0.12); else if (th < 0.8) t.copy(cI); else t.copy(cI).lerp(cL, Math.min(1, (th - 0.8) / 0.14));
    a[i * 3] = t.r; a[i * 3 + 1] = t.g; a[i * 3 + 2] = t.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.translate(0, 0, IRIS_D); return g;
}

/* نلبّس البطل وجه إنسان: نشيل العصابة والخياطة والفم القديم، ونضيف عيون وجفون وحواجب وفم يتحرك */
export function dressAvatar(h) {
  const head = h.head, rm = [];
  for (const c of head.children) {
    const gp = c.geometry && c.geometry.parameters, ty = c.geometry && c.geometry.type;
    if (ty === 'CylinderGeometry' && gp.openEnded && Math.abs(gp.radiusTop - 0.156) < 0.002) rm.push(c);
    else if (ty === 'BoxGeometry' && Math.abs(gp.height - 0.2) < 0.001 && Math.abs(gp.depth - 0.012) < 0.001) rm.push(c);
    else if (ty === 'TorusGeometry' && Math.abs(gp.radius - 0.158) < 0.002) rm.push(c);
    else if (ty === 'BoxGeometry' && Math.abs(gp.width - 0.035) < 0.001 && Math.abs(gp.height - 0.008) < 0.001) rm.push(c);
    else if (c.material === h.look.hair) rm.push(c);
  }
  rm.forEach((c) => head.remove(c));
  const skinMesh = head.children.find((c) => c.material === h.look.skin);
  const skin = h.look.skin, F = { skin, skinMesh };
  /* بياض العينين (ثابت) + لمعة الضوء (ثابتة مع الراس، زي الحقيقة) */
  const sclera = new THREE.Mesh(merge([part(new THREE.SphereGeometry(EYE.r, 18, 14), '#f6f2ec', EYE.x, EYE.y, EYE.z), part(new THREE.SphereGeometry(EYE.r, 18, 14), '#f6f2ec', -EYE.x, EYE.y, EYE.z)]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3 }));
  head.add(sclera); F.sclera = sclera;
  const hl = []; for (const s of [1, -1]) { const d = new V3(-0.2, 0.26, 0.94).normalize().multiplyScalar(EYE.r + 0.0032); hl.push(part(new THREE.SphereGeometry(0.0026, 8, 6), '#ffffff', s * EYE.x + d.x, EYE.y + d.y, EYE.z + d.z)); }
  const glint = new THREE.Mesh(merge(hl), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); head.add(glint); F.glint = glint;
  /* القزحية لكل عين لحالها (تدور حول مركز عينها) */
  const irisMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22 }), ig = irisGeo('#5b3a22');
  F.eyes = [1, -1].map((s) => { const piv = new THREE.Group(); piv.position.set(s * EYE.x, EYE.y, EYE.z); const m = new THREE.Mesh(ig, irisMat); piv.add(m); head.add(piv); return piv; });
  F.irisMat = irisMat;
  /* الجفن الفوقاني: نصف كرة لون البشرة، الاثنين قطعة وحدة تدور حول خط العينين */
  const lidG = (s) => { const g = new THREE.SphereGeometry(EYE.r + 0.0024, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2); g.translate(s * EYE.x, 0, 0); return g; };
  const lidMat = skin.clone(); lidMat.side = THREE.DoubleSide; F.lidMat = lidMat;
  const lids = new THREE.Mesh(mergeGeometries([lidG(1), lidG(-1)]), lidMat); lids.position.set(0, EYE.y, EYE.z); head.add(lids); F.lids = lids;
  /* حواجب + فم */
  const browMat = new THREE.MeshStandardMaterial({ color: '#2a211c', roughness: 0.8 }); F.browMat = browMat;
  const brows = new THREE.Mesh(merge([part(new THREE.BoxGeometry(0.036, 0.0075, 0.012), '#ffffff', EYE.x, 0, 0, 0, 0.18, 0.13), part(new THREE.BoxGeometry(0.036, 0.0075, 0.012), '#ffffff', -EYE.x, 0, 0, 0, -0.18, -0.13)]), browMat);
  brows.material.vertexColors = true; F.browY = 0.052; brows.position.set(0, F.browY, 0.1335); head.add(brows); F.brows = brows;
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8), new THREE.MeshStandardMaterial({ color: '#6e2f2f', roughness: 0.55 }));
  F.mouthY = -0.071; mouth.position.set(0, F.mouthY, 0.1322); mouth.scale.set(0.02, 0.0052, 0.008); head.add(mouth); F.mouth = mouth; F.mouthS = mouth.scale.clone();
  /* (اللمسة الإنسانية) خط الابتسامة: قوس لفوق ملزوق على انحناءة الوجه، وفم الضحكة: نص بيضة غامق (شكل D) وفوقه سنون */
  const faceMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
  const AR = 0.62 * Math.PI, arcG = part(new THREE.TorusGeometry(0.026, 0.0029, 5, 22, AR), '#6e2f2f', 0, 0, 0, 0, 0, -Math.PI / 2 - AR / 2, 1, 0.6, 1);
  { const q = arcG.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, q.getZ(i) - 3.6 * q.getX(i) * q.getX(i)); arcG.computeVertexNormals(); }
  const arc = new THREE.Mesh(arcG, faceMat); arc.position.set(0, F.mouthY + 0.0135, 0.1352); arc.visible = false; head.add(arc); F.arc = arc;
  const grinG = merge([part(new THREE.SphereGeometry(1, 18, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), '#4a1c1f', 0, 0, 0, 0, 0, 0, 0.026, 0.017, 0.006), part(new THREE.BoxGeometry(0.03, 0.0042, 0.0016), '#f4efe6', 0, -0.0026, 0.0056), part(new THREE.SphereGeometry(1, 10, 6), '#b0484e', 0, -0.0125, 0.0036, 0, 0, 0, 0.011, 0.0042, 0.0026)]);
  /* عيون الضحكة «^^»: قوس صغير فوق كل جفن مسكّر */
  const cr = (sx) => { const g = part(new THREE.TorusGeometry(0.0155, 0.0019, 4, 14, 0.7 * Math.PI), '#2a1c18', sx, 0, 0, 0, 0, Math.PI / 2 - 0.35 * Math.PI, 1, 0.8, 1); const q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, q.getZ(i) - 19 * (q.getX(i) - sx) * (q.getX(i) - sx)); return g; };
  const lash = new THREE.Mesh(merge([cr(EYE.x), cr(-EYE.x)]), faceMat); lash.position.set(0, EYE.y - 0.012, EYE.z + EYE.r + 0.0034); lash.visible = false; head.add(lash); F.lash = lash;
  const grin = new THREE.Mesh(grinG, faceMat); grin.position.set(0, F.mouthY + 0.0045, 0.1318); grin.visible = false; head.add(grin); F.grin = grin;
  /* الشعر/الغطاء: قطعة وحدة نبدلها حسب الاختيار */
  F.hairMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide });
  F.hair = null; F.body = h; return F;
}

function hairGeo(st, col) {
  const p = [];
  if (st === 'spiky') {
    p.push(part(new THREE.SphereGeometry(0.16, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), col, 0, 0.02, -0.01));
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + (i % 2) * 0.15, el = 0.35 + (i % 3) * 0.28, len = 0.16 + ((i * 7) % 5) * 0.025;
      const dir = new V3(Math.cos(a) * Math.cos(el), Math.sin(el) + 0.25, Math.sin(a) * Math.cos(el)); if (dir.normalize().z > 0.55) dir.y += 0.5; dir.normalize();
      const g = new THREE.ConeGeometry(0.05, len, 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), dir)); g.translate(dir.x * 0.13, dir.y * 0.13 + 0.04, dir.z * 0.13 - 0.01);
      p.push(part(g, col));
    }
  } else if (st === 'short' || st === 'long') {
    /* طاقية شعر مايلة: خط الجبهة فوق الحواجب، وتنزل ورا للرقبة */
    const cap = new THREE.SphereGeometry(0.163, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.505); cap.rotateX(-0.47); cap.scale(1.0, 1.02, 1.06); cap.translate(0, 0.012, -0.012); p.push(part(cap, col));
    const fr = new THREE.SphereGeometry(0.12, 16, 6, 0, Math.PI * 2, 0, Math.PI * 0.3); fr.scale(1.15, 0.55, 0.9); fr.rotateX(0.55); fr.translate(0.012, 0.085, 0.075); p.push(part(fr, col));
    for (const s of [1, -1]) p.push(part(new THREE.BoxGeometry(0.02, 0.06, 0.03), col, s * 0.142, -0.005, 0.02, 0, 0, s * 0.08));
    if (st === 'long') {
      const cur = new THREE.CylinderGeometry(0.162, 0.19, 0.34, 22, 1, true, Math.PI - 1.75, 3.5); cur.translate(0, -0.13, -0.012); p.push(part(cur, col));
      for (const s of [1, -1]) { const lk = new THREE.CylinderGeometry(0.03, 0.022, 0.3, 8, 1, true); lk.translate(s * 0.142, -0.12, 0.05); p.push(part(lk, col)); }
    }
  } else if (st === 'ghutra') {
    const w = '#f5f5f1', k = '#141414';
    const cap = new THREE.SphereGeometry(0.172, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.52); cap.rotateX(-0.3); cap.translate(0, 0.01, -0.006); p.push(part(cap, w));
    const dr = new THREE.CylinderGeometry(0.17, 0.27, 0.4, 24, 1, true, Math.PI - 2.3, 4.6); dr.translate(0, -0.18, -0.02); p.push(part(dr, w));
    for (const y of [0.093, 0.112]) { const t = new THREE.TorusGeometry(0.152, 0.011, 8, 40); t.rotateX(Math.PI / 2 - 0.3); t.translate(0, y, -0.012); p.push(part(t, k)); }
  } else if (st === 'hijab') {
    const top = new THREE.SphereGeometry(0.168, 30, 6, 0, Math.PI * 2, 0, Math.PI * 0.36); top.translate(0, 0.004, -0.004); p.push(part(top, col));
    const side = new THREE.SphereGeometry(0.168, 26, 12, Math.PI / 2 + 0.62, Math.PI * 2 - 1.24, Math.PI * 0.36, Math.PI * 0.44); side.translate(0, 0.004, -0.004); p.push(part(side, col));
    const dr = new THREE.CylinderGeometry(0.128, 0.27, 0.24, 26, 1, true); dr.translate(0, -0.235, -0.006); p.push(part(dr, col));
  }
  return p.length ? merge(p) : null;
}
export function applyLook(F, look) {
  const L = cleanLook(look); F.look = L;
  F.skin.color.set(L.sk); F.lidMat.color.set(L.sk);
  const cloth = L.st === 'hijab' || L.st === 'ghutra';
  F.browMat.color.set(cloth ? '#2a211c' : new THREE.Color(L.hc).multiplyScalar(0.82).getStyle());
  if (F.hair) { F.hair.geometry.dispose(); F.hair.removeFromParent(); F.hair = null; }
  const hc = L.st === 'hijab' ? new THREE.Color(L.hc).lerp(new THREE.Color('#6b6f86'), L.hc === HAIR[0] ? 0.15 : 0.25).getStyle() : L.hc;
  const g = hairGeo(L.st, hc); if (g) { F.hair = new THREE.Mesh(g, F.hairMat); F.body.head.add(F.hair); }
}

/* ---------- الحياة: كل فريم لكل شخص ---------- */
/* وضعيات السرير (نفس مفاتيح BASE) وارتفاع الحوض فوق الأرض */
export const LIE1 = { rootPitch: -1.5708, rootRoll: 0, hipX: 0, hipYaw: 0, spineX: 0.26, spineY: 0, chestX: 0.08, headX: 0.34, headY: 0.3, shLx: 0.25, shLz: 0.55, elL: 0.9, shRx: 0.7, shRz: 0.2, elR: 1.3, thLx: 0.02, thLz: 0.07, knL: 0.06, thRx: 0.22, thRz: 0.05, knR: 0.42 };
export const LIE2 = { rootPitch: 0, rootRoll: 1.5, hipX: 0, hipYaw: 0, spineX: 0.2, spineY: 0, chestX: 0.06, headX: -0.28, headY: 0, shLx: 1.1, shLz: 0.25, elL: 0.5, shRx: 0.9, shRz: 0.1, elR: 1.7, thLx: 1.15, thLz: -0.25, knL: 1.0, thRx: 0.6, thRz: 0.1, knR: 1.1 };
export const BED_TOP = 0.52, BED_HIP1 = 0.61, BED_HIP2 = 0.7;
export class Life {
  constructor(av) {
    const y0 = Number.isFinite(av.yaw) ? av.yaw : 0; this.av = av; this.t = Math.random() * 10; this.lastYaw = y0;
    this.blinkT = 1 + Math.random() * 2.5; this.blinkPh = -1; this.dbl = false; this.blink = 0;
    this.sacT = 0.6; this.sac = { y: 0, p: 0 }; this.eye = { y: 0, p: 0 }; this.lockT = 0; this.away = 0; this.prevTgt = null;
    this.ws = 0; this.wsT = 3 + Math.random() * 4; this.wsTarget = 0; this.idleW = 0;
    this.stepPh = 0; this.stepW = 0;
    this.nod = 0; this.nodV = 0; this.nodCool = 0; this.listenT = 2.5; this.lvPrev = 0; this.jaw = 0; this.brow = 0; this.talkW = 0; this.smile = 0;
    this.look = { y: y0, p: 0 }; this.lookW = 0; this.floorW = 0;
    /* «تعابيري» من الكاميرا: قيم ناعمة + وزن يدخل ويطلع بهدوء */
    this.ex = new Float32Array(12); this.exW = 0;
    /* (اللمسة الإنسانية) الضحكة وابتسامة الرد لما شريكك يضحك أو يلوّح لك */
    this.joy = 0; this.lPh = 0;
  }
  /* الوضعية الأساسية + الإضافات الحية، ترجع سرعة المزج */
  pose(p, dt, av) {
    const t = (this.t += dt), br = Math.sin(t * 1.55);
    const yr = dt > 0 ? wrapA(av.yaw - this.lastYaw) / dt : 0; this.lastYaw = av.yaw;
    const sitting = !!av.sit, floor = !!av.floor && !sitting, moving = av.spd > 0.06 && !sitting && !floor;
    let rate = 7, fast = null;
    if (sitting) {
      Object.assign(p, { hipY: -0.33, thLx: 1.32, thRx: 1.32, knL: 1.27, knR: 1.27, thLz: 0.07, thRz: 0.07, spineX: -0.16 + br * 0.012, chestX: 0.05 + br * 0.016, headX: 0.1, headY: Math.sin(t * 0.3) * 0.05, shLx: 0.18, shRx: 0.18, elL: 0.9, elR: 0.9, shLz: 0.2 + br * 0.01, shRz: 0.2 + br * 0.01 }); rate = 8;
    } else if (floor) {
      Object.assign(p, { hipY: -0.8, thLx: 2.36, thRx: 2.36, knL: 1.83, knR: 1.83, thLz: 0.17, thRz: 0.17, spineX: 0.1 + br * 0.012, chestX: 0.06 + br * 0.016, headX: 0.02, shLx: 0.9, shRx: 0.9, elL: 0.55, elR: 0.55, shLz: 0.16, shRz: 0.16 }); rate = 6;
    } else if (moving) {
      const A = clamp(av.spd / 4.2, 0.24, 0.8), ph = (av.phase += dt * av.spd * 6.283 / (1.3 + av.spd * 0.3));
      p.thLx = Math.sin(ph) * A; p.thRx = -Math.sin(ph) * A;
      p.knL = 0.12 + A * 1.2 * Math.max(0, Math.cos(ph)); p.knR = 0.12 + A * 1.2 * Math.max(0, -Math.cos(ph));
      p.shLx = -Math.sin(ph) * 0.7 * A; p.shRx = Math.sin(ph) * 0.7 * A; p.elL = p.elR = 0.25 + 0.5 * A; p.shLz = p.shRz = 0.1;
      p.spineX = 0.04 + 0.15 * A + br * 0.01; p.hipY = -0.03 * A + Math.abs(Math.cos(ph)) * 0.04 * A; p.spineY = Math.sin(ph) * 0.1 * A; p.hipYaw = -Math.sin(ph) * 0.08 * A;
      rate = 12;
    } else {
      Object.assign(p, { chestX: br * 0.024, spineX: 0.05 + br * 0.006, hipY: br * 0.006 - 0.02, knL: 0.08, knR: 0.08, thLx: 0.03, thRx: 0.03, shLx: 0.05, shRx: 0.05, shLz: 0.1 + br * 0.014, shRz: 0.1 + br * 0.014, elL: 0.22, elR: 0.22, headX: 0.02 });
    }
    /* تحويل الوزن: كل ٤–١٠ ثواني يرتاح على رجل */
    const idle = !sitting && !floor && !moving; this.idleW += ((idle ? 1 : 0) - this.idleW) * ease(4, dt);
    if (idle && (this.wsT -= dt) <= 0) { this.wsT = 4 + Math.random() * 6; this.wsTarget = this.wsTarget ? (Math.random() < 0.35 ? 0 : -this.wsTarget) : (Math.random() < 0.5 ? -1 : 1); }
    if (!idle) this.wsTarget = 0;
    this.ws += (this.wsTarget - this.ws) * ease(1.5, dt);
    if (idle) {
      const w = this.ws; p.rootRoll += w * 0.02; p.hipYaw += w * 0.05; p.spineY -= w * 0.03;
      if (w > 0) { p.knR += 0.22 * w; p.thRx += 0.07 * w; } else { p.knL -= 0.22 * w; p.thLx -= 0.07 * w; }
      /* لف بالمكان: خطوات صغيرة بدل ما يدور كأنه تمثال */
      const turning = Math.abs(yr) > 0.45; this.stepW += ((turning ? 1 : 0) - this.stepW) * ease(turning ? 12 : 5, dt);
      if (this.stepW > 0.01) {
        this.stepPh += Math.min(Math.abs(yr), 6) * dt * 1.15; const s = Math.sin(this.stepPh * Math.PI), lift = 0.55 * this.stepW;
        p.knL += Math.max(0, s) * lift; p.knR += Math.max(0, -s) * lift; p.thLx += Math.max(0, s) * lift * 0.45; p.thRx += Math.max(0, -s) * lift * 0.45; p.hipY -= 0.012 * this.stepW;
        fast = { knL: 20, knR: 20, thLx: 20, thRx: 20 };
      }
    } else this.stepW = 0;
    this.floorW += ((floor ? 1 : 0) - this.floorW) * ease(5, dt);
    /* إيماءة التلويح (باقي الإيماءات بالـIK بعد المزج) */
    const g = av.gest;
    if (g && g.k === 'wave') {
      const k = sstep(0, 0.3, g.t) * (1 - sstep(g.d - 0.45, g.d, g.t));
      p.shRz = lerp(p.shRz, 2.45 + 0.24 * Math.sin(g.t * 10.5), k); p.shRx = lerp(p.shRx, 0.4, k); p.elR = lerp(p.elR, 0.6, k);
      fast = Object.assign(fast || {}, { shRz: 24, shRx: 24, elR: 24 });
    }
    if (g && g.k === 'heart') { const k = sstep(0, 0.25, g.t) * (1 - sstep(g.d - 0.4, g.d, g.t)); p.shLx = lerp(p.shLx, 1.1, k); p.shRx = lerp(p.shRx, 1.1, k); p.elL = lerp(p.elL, 1.5, k); p.elR = lerp(p.elR, 1.5, k); }
    const hugK = Math.max(av.hugW || 0, (av.kissW || 0) * 0.85);
    if (hugK > 0.01) { const k = hugK; p.shLx = lerp(p.shLx, 1.2, k); p.shRx = lerp(p.shRx, 1.2, k); p.shLz = lerp(p.shLz, 0.45, k); p.shRz = lerp(p.shRz, 0.45, k); p.elL = lerp(p.elL, 0.9, k); p.elR = lerp(p.elR, 0.9, k); p.spineX += 0.08 * k + 0.05 * (av.kissW || 0); }
    /* الضحكة بالجسم: الصدر والكتوف تهتز مع «ها-ها» (٤٫٦ بالثانية)، وانحناءة خفيفة لقدّام، واليد تروح للبطن لو الضحكة قوية */
    const lw = av.laughW || 0;
    if (lw > 0.01) {
      this.lPh += dt * 4.6 * Math.PI * 2; const b = Math.sin(this.lPh), up = Math.max(0, b);
      p.chestX += lw * (0.05 + 0.045 * b); p.spineX += lw * 0.07; p.shLz += lw * 0.05 * up; p.shRz += lw * 0.05 * up; p.hipY -= lw * 0.006 * up;
      fast = Object.assign(fast || {}, { chestX: 26, shLz: 26, shRz: 26, hipY: 26 });
    } else this.lPh = 0;
    /* السرير: هو على ظهره ومخدّة تحت كتوفه (صدره مرفوع شوي وراسه لها)، وهي على جنبها مقابله وراسها على صدره ورجولها مثنية.
       lieK: كم نزل على السرير (٠ واقف، ١ مستلقي)، والارتفاع محسوب على طول الجسم عشان الظهر أو الجنب يلمس الفراش */
    const lk = av.lie ? av.lieK || 0 : 0;
    if (lk > 0.001) {
      const w = sstep(0, 1, lk), B = av.lie === 1 ? LIE1 : LIE2, Y = av.lie === 1 ? BED_HIP1 : BED_HIP2, bs = (av.h && av.h.bs) || 1;
      for (const k in B) p[k] = lerp(p[k], B[k], w);
      /* وقت البوسة هي ترفع صدرها وراسها (أو تنزّله) لين فمها يوصل فمه (ko.r يجي من السرير) */
      if (av.lie === 2 && av._ko) p.rootRoll += av._ko.r * w;
      /* بوسة بالسرير: هو يلف راسه لها، وهي ترفع وجهها له */
      const kb = av.kissW || 0; if (kb > 0.01) { if (av.lie === 1) { p.headY = lerp(p.headY, 0.95, kb); p.headX = lerp(p.headX, 0.1, kb); } else p.headX = lerp(p.headX, -0.05, kb); }
      /* الحوض فوق نقطة دوران الجسم بـ0.4، فلما يميل الجسم ينزل الحوض: نحسب الارتفاع على الميلة الحالية */
      const cp = Math.cos(p.rootPitch) * Math.cos(p.rootRoll), hy = av.real && av.real.hipYFor ? av.real.hipYFor(Y, bs, cp) : (Y - 0.4 * bs * cp) / bs - 0.55;
      p.hipY = lerp(p.hipY, hy, w); p.chestX += br * 0.018 * w;
      rate = 14; fast = null;
    }
    return { rate, fast };
  }
  /* بعد المزج: الراس والعيون والجفون والفم والحواجب */
  post(dt, av, ctx) {
    const h = av.h, F = av.face, t = this.t, lv = av.muted ? 0 : av.level, mate = ctx.mate;
    const X = av.expr, E = this.ex; this.exW += ((X ? 1 : 0) - this.exW) * ease(X ? 6 : 2, dt);
    if (X) for (let i = 0; i < 12; i++) E[i] += (X[i] - E[i]) * ease(i === 0 ? 40 : 16, dt);
    const xw = this.exW;
    /* النظرة: هدف عالمي (yaw/pitch) نوصله بنعومة */
    if (av.look && Number.isFinite(av.look.y) && Number.isFinite(av.look.p)) { this.look.y = wrapA(this.look.y + wrapA(av.look.y - this.look.y) * ease(9, dt)); this.look.p += (av.look.p - this.look.p) * ease(9, dt); }
    if (!Number.isFinite(this.look.y) || !Number.isFinite(this.look.p)) { this.look.y = av.yaw; this.look.p = 0; }
    this.lookW += ((av.look ? 1 : 0) - this.lookW) * ease(3, dt);
    /* بالضمّة والبوسة الراس ما يلحق نظرة الكاميرا: يبقى على شريكك */
    const emb = 1 - Math.max(av.hugW || 0, av.kissW || 0, av.lie ? av.lieK || 0 : 0);
    const rel = (clamp(wrapA(this.look.y - av.yaw), -1.25, 1.25) * this.lookW + Math.sin(t * 0.41) * 0.16 * (1 - this.lookW) * this.idleW) * emb;
    const pit = clamp(this.look.p, -0.5, 0.42) * this.lookW * emb;
    /* الكلام: هزّات راس على مقاطع الكلام، وهزّة استماع لما الثاني يتكلم */
    if (lv > 0.05 && this.lvPrev <= 0.05 && this.nodCool <= 0) { this.nodV += 1.0 + Math.random() * 0.7; this.nodCool = 0.35 + Math.random() * 0.55; this.brow = Math.min(1, this.brow + 0.45); }
    this.nodCool -= dt; this.lvPrev = lv;
    if (ctx.mateTalk && lv < 0.03 && (this.listenT -= dt) <= 0) { this.listenT = 2.2 + Math.random() * 3; this.nodV += 0.75; }
    const sdt = Math.min(dt, 0.05); for (let left = dt; left > 1e-6; left -= sdt) { const s = Math.min(sdt, left); this.nodV += (-70 * this.nod - 11 * this.nodV) * s; this.nod += this.nodV * s; }
    this.talkW += ((lv > 0.03 ? 1 : 0) - this.talkW) * ease(2, dt);
    const roll = Math.sin(t * 0.9) * 0.05 * this.talkW + Math.sin(t * 0.23) * 0.015;
    const g = av.gest, gk = g && g.k !== 'laugh' ? sstep(0, 0.3, g.t) * (1 - sstep(g.d - 0.4, g.d, g.t)) : 0, lw = av.laughW || 0;
    /* ابتسامة الرد: شريكك يضحك (ضحكته تعدي) أو يلوّح لك أو يرسل قلب. تجي متأخرة شوي مثل الإنسان */
    const mg = mate && mate.gest, mgk = mg && (mg.k === 'wave' || mg.k === 'heart') ? sstep(0.25, 0.7, mg.t) * (1 - sstep(mg.d - 0.3, mg.d + 0.6, mg.t)) : 0;
    const jt = Math.max(mate ? (mate.laughW || 0) * 0.8 : 0, mgk * 0.65); this.joy += (jt - this.joy) * ease(jt > this.joy ? 3.2 : 1.4, dt);
    const mt = mate && mate.touch && !mate.touch.self ? mate.touch : null, tw = mt ? mt.w : 0;
    this.smile += (Math.max(gk, (av.hugW || 0) * (1 - (av.kissW || 0) * 0.7), (av.holdW || 0) * 0.5, E[2] * xw, lw, this.joy, tw * 0.75) - this.smile) * ease(xw > 0.3 || lw > 0.3 ? 14 : 5, dt);
    h.neck.rotation.set(-pit * 0.35, rel * 0.38, 0);
    h.head.rotation.x += -pit * 0.6 + this.nod;
    h.head.rotation.y += rel * 0.5;
    h.head.rotation.z = roll + (g && g.k === 'wave' ? 0.1 * gk : 0) - 0.16 * (av.hugW || 0) * (1 - (av.kissW || 0)) + 0.42 * (av.kissW || 0) + 0.06 * this.joy + (mt && (mt.z === 'cheek' || mt.z === 'hair') ? tw * 0.14 * ((mt.g || towardOf(av, mate)) >= 0 ? 1 : -1) : 0);
    /* الراس يرجع لورا شوي مع الضحكة ويهتز معها */
    if (lw > 0.01) h.head.rotation.x -= lw * (0.12 + 0.05 * Math.sin(this.lPh + 0.6));
    h.spine.rotation.y += rel * 0.12;
    if (av.hugW > 0.01) { const hy = av.hugW * (1 - (av.kissW || 0)); h.head.rotation.y -= 0.55 * hy; h.neck.rotation.y -= 0.2 * hy; }
    /* البوسة: الاثنين يميلون راسهم لنفس الجهة (كل واحد ليمينه) عشان الخشوم تمر جنب بعض */
    if (av.kissW > 0.01) { h.head.rotation.y -= 0.3 * av.kissW; h.neck.rotation.y -= 0.1 * av.kissW; }
    /* راسك الحقيقي: لفّة ورفعة وميلان (الرقبة تاخذ جزء عشان تطلع طبيعية) */
    if (xw > 0.01) { h.neck.rotation.y += E[7] * 0.25 * xw; h.head.rotation.y += E[7] * 0.75 * xw; h.neck.rotation.x -= E[8] * 0.2 * xw; h.head.rotation.x -= E[8] * 0.7 * xw; h.head.rotation.z = lerp(h.head.rotation.z, E[9] * 0.85, xw); }
    /* راسها على كتفك (على الكنبة): الظهر يميل لجهتك والراس يرتاح. (الصدر ما نلمسه: دورانه الجانبي ما يرجع كل إطار) */
    if (av.lean && av.lean.w > 0.01) { const lw2 = av.lean.w * av.lean.s; h.spine.rotation.z -= lw2 * 0.34; h.head.rotation.z -= lw2 * 0.3; h.head.rotation.x += av.lean.w * 0.05; }
    h.body.position.x = this.ws * 0.03 * this.idleW;
    /* القدم مسطحة على الأرض لما يجلس على الأرض */
    if (this.floorW > 0.01) { const c = h.cur; h.ftL.rotation.x = lerp(h.ftL.rotation.x, c.thLx - c.knL, this.floorW); h.ftR.rotation.x = lerp(h.ftR.rotation.x, c.thRx - c.knR, this.floorW); }
    if (!F) return;
    /* العيون: تلتقي بعيون الثاني إذا كان قدامك، وإلا تتلفت بنظرات صغيرة طبيعية */
    h.root.updateMatrixWorld(true);
    let ty = this.sac.y, tp = this.sac.p, locked = false;
    if ((this.sacT -= dt) <= 0) { this.sacT = 0.5 + Math.random() * 1.8; this.sac.y = (Math.random() - 0.5) * 0.26; this.sac.p = (Math.random() - 0.5) * 0.12; }
    if (mate && mate.h) {
      mate.h.head.getWorldPosition(_v); _v.y += 0.02; h.head.worldToLocal(_v); _v.y -= EYE.y; _v.z -= EYE.z;
      const ey = Math.atan2(_v.x, _v.z), ep = Math.atan2(_v.y, Math.hypot(_v.x, _v.z)), d = _v.length();
      if (_v.z > 0 && Math.abs(ey) < 0.75 && Math.abs(ep) < 0.5 && d < 7) {
        this.lockT += dt;
        if (this.away > 0) { this.away -= dt; } else if (this.lockT > 2.6 + Math.random() * 3) { this.lockT = 0; this.away = 0.45 + Math.random() * 0.5; this.awayY = (Math.random() < 0.5 ? -1 : 1) * 0.3; }
        if (this.away <= 0) { ty = ey + this.sac.y * 0.12; tp = ep + this.sac.p * 0.12; locked = true; } else { ty = this.awayY; tp = -0.08; }
      } else this.lockT = 0;
    }
    if (g && g.k === 'heart') { ty = 0; tp = -0.05; }
    /* نظرتك الحقيقية فوق النظرة لشريكك (لما تطالع الشاشة يبقى يطالعه، ولما تشيح عيونك تشيح) */
    ty += E[5] * 0.42 * xw; tp += E[6] * 0.3 * xw;
    ty = clamp(ty, -0.42, 0.42); tp = clamp(tp, -0.3, 0.3);
    if (this.blinkPh < 0 && Math.abs(ty - this.eye.y) > 0.32 && this.blinkT > 0.4) this.blinkPh = 0;
    this.eye.y += (ty - this.eye.y) * ease(locked ? 22 : 26, dt); this.eye.p += (tp - this.eye.p) * ease(22, dt);
    for (const e of F.eyes) e.rotation.set(-this.eye.p, this.eye.y, 0);
    /* الرمش: كل ٢–٦ ثواني (وأحياناً رمشتين) */
    if (this.blinkPh < 0 && (this.blinkT -= dt) <= 0) { this.blinkPh = 0; this.blinkT = 1.8 + Math.random() * 3.8; this.dbl = Math.random() < 0.15; }
    let bl = 0;
    if (this.blinkPh >= 0) { const ph = (this.blinkPh += dt); bl = ph < 0.06 ? ph / 0.06 : ph < 0.09 ? 1 : ph < 0.19 ? 1 - (ph - 0.09) / 0.1 : 0; if (ph >= 0.19) { if (this.dbl) { this.dbl = false; this.blinkPh = 0; } else this.blinkPh = -1; } }
    /* الرمش الحقيقي يحل محل الرمش التلقائي */
    if (xw > 0.5) { this.blinkPh = -1; this.blinkT = Math.max(this.blinkT, 0.8); }
    bl = lerp(bl, E[0], xw); this.bl = bl;
    const open = Math.min(1.25, -0.2 - this.eye.p * 0.6 + this.smile * 0.22 + E[11] * 0.38 * xw + lw * 0.95 + this.joy * 0.18);
    const lr = F.lids.rotation.x = lerp(open, 1.48, bl);
    /* العين مسكّرة (رمشة أو ضحكة قوية «^^»): نخفي البؤبؤ واللمعة عشان ما يطلعون من ورا الجفن */
    const shut = lr > 0.86; if (F.glint.visible === shut) { F.glint.visible = !shut; F.eyes[0].visible = F.eyes[1].visible = !shut; }
    F.lash.visible = shut && lw > 0.3 && bl < 0.5;
    /* الفم من مستوى الصوت (يفتح بسرعة ويسكّر أبطأ) */
    const vs = av.vis, jv = Math.max(vs ? (av.muted ? 0 : clamp(vs[0] * 1.9, 0, 1)) : clamp((lv - 0.012) * 9, 0, 1), lw * (0.42 + 0.3 * Math.max(0, Math.sin(this.lPh)))), jw = lerp(jv, Math.max(E[1], jv * 0.25), xw); this.jaw += (jw - this.jaw) * ease(vs ? 48 : jw > this.jaw ? 30 : 14, dt);
    const S = F.mouthS, pk = E[10] * xw, sm = this.smile;
    /* فم الضحكة (D) لما يضحك أو يبتسم وفمه مفتوح، وإلا الفم العادي + خط الابتسامة */
    const gw = clamp(Math.max(lw * 1.4, (sm - 0.45) * 2 * clamp(this.jaw * 3, 0, 1)), 0, 1);
    if (F.grin) { F.grin.visible = gw > 0.05; if (F.grin.visible) F.grin.scale.set(0.85 + 0.45 * gw + sm * 0.1, 0.3 + 0.95 * gw * (0.6 + this.jaw * 0.9), 1); }
    const aw = sm * (1 - gw); F.mouth.visible = gw < 0.6 && !(aw > 0.4 && this.jaw < 0.15);
    F.mouth.scale.set(S.x * (1 - this.jaw * 0.12 + sm * 0.28) * (1 - pk * 0.35), S.y * (1 + this.jaw * 2.6) * (1 - sm * 0.35), S.z * (1 + this.jaw * 0.3 + pk * 0.4)); F.mouth.position.y = F.mouthY - this.jaw * 0.005 + sm * 0.002;
    if (F.arc) { F.arc.visible = aw > 0.06; if (F.arc.visible) F.arc.scale.set(0.8 + 0.35 * aw, 0.35 + 0.9 * aw, 1); }
    this.brow = Math.max(0, this.brow - dt * 1.2);
    F.brows.position.y = F.browY + this.brow * 0.005 * (1 - xw) + this.smile * 0.004 + (locked ? 0.0015 : 0) + (E[3] * 0.009 - E[4] * 0.006) * xw + lw * 0.004 + this.joy * 0.002;
  }
  /* اللمس: الكفوف توصل لمكانها فعلاً (قلب، ضمّة، مسك يد، يدين على الركب) */
  contact(dt, av, ctx) {
    const h = av.h, g = av.gest;
    const fwd = _v2.set(Math.sin(av.yaw), 0, Math.cos(av.yaw)), left = _v3.set(Math.cos(av.yaw), 0, -Math.sin(av.yaw));
    let used = 0;
    if (g && g.k === 'heart') {
      const k = sstep(0, 0.35, g.t) * (1 - sstep(g.d - 0.45, g.d, g.t));
      if (k > 0.01) { h.chest.getWorldPosition(_v); _v.addScaledVector(fwd, 0.3); _v.y += 0.14; armIK(h, 'L', _v4.copy(_v).addScaledVector(left, 0.036), k); armIK(h, 'R', _v4.copy(_v).addScaledVector(left, -0.036), k); used = k; }
    }
    const mate = ctx.mate;
    const hugA = Math.max(av.hugW || 0, (av.kissW || 0) * 0.85);
    if (hugA > 0.01 && mate) {
      const mf = _v4.set(Math.sin(mate.yaw), 0, Math.cos(mate.yaw)); mate.h.chest.getWorldPosition(_v); _v.addScaledVector(mf, -0.2);
      const tL = _hL.copy(_v).addScaledVector(left, 0.1); tL.y += 0.06; const tR = _hR.copy(_v).addScaledVector(left, -0.1); tR.y -= 0.16;
      armIK(h, 'L', tL, hugA); armIK(h, 'R', tR, hugA); used = Math.max(used, hugA);
    }
    if (av.holdW > 0.01 && ctx.holdPt) { armIK(h, ctx.holdSide, ctx.holdPt, av.holdW * (1 - used)); }
    /* لمسة حنونة (شعر، خد، كتف، ظهر): الكف يوصل لنفس النقطة بجسمها */
    const T = av.touch; if (T && T.w > 0.01 && (mate || T.self) && av.hugW < 0.1) { const P = T.self ? zonePoint(av, T.z, T.s === 'L' ? 1 : -1, T.t, _tv) : zonePoint(mate, T.z, T.g || towardOf(mate, av), T.t, _tv); if (P) { armIK(h, T.s, P, T.w * (1 - used)); used = Math.max(used, T.w); } }
    /* ضحكة قوية: يده على بطنه (الكف يوصل للبطن فعلاً)، إلا لو يده مشغولة بشي ثاني */
    const lw = av.laughW || 0, side = av.holdW > 0.1 && ctx.holdSide === 'L' ? 'R' : 'L';
    if (lw > 0.02 && !(g && (g.k === 'wave' || g.k === 'heart')) && av.hugW < 0.1) {
      const k = sstep(0.15, 0.85, lw) * 0.9 * (1 - used);
      if (k > 0.01) { h.chest.getWorldPosition(_v); _v.y -= 0.3; _v.addScaledVector(fwd, 0.165); _v.addScaledVector(left, side === 'L' ? 0.05 : -0.05); armIK(h, side, _v, k); }
    }
    if (this.floorW > 0.01) {
      const w = this.floorW * (1 - used);
      if (w > 0.01) for (const [side, kn] of [['L', h.knL], ['R', h.knR]]) { if (av.holdW > 0.01 && ctx.holdSide === side) continue; kn.getWorldPosition(_v); _v.y += 0.07; _v.addScaledVector(fwd, -0.03); armIK(h, side, _v, w); }
    }
  }
}

/* نقطة مسك اليد بين شخصين، وأي يد (يمين/يسار) لكل واحد */
export function holdPoint(a, b, sofaPt, keep) {
  const la = _v.set(Math.cos(a.yaw), 0, -Math.sin(a.yaw)), dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z;
  const ja = dx * la.x + dz * la.z, lb = _v2.set(Math.cos(b.yaw), 0, -Math.sin(b.yaw)), jb = -dx * lb.x - dz * lb.z; let sa = ja > 0 ? 'L' : 'R', sb = jb > 0 ? 'L' : 'R', sw = '';
  /* keep: اليدين الماسكة الحين (مثلاً 'LR'). sw: صار لازم نبدّل (الثاني صار بالجهة الثانية بوضوح) */
  if (keep) { const na = sa !== keep[0] && Math.abs(ja) > 0.16 ? sa : keep[0], nb = sb !== keep[1] && Math.abs(jb) > 0.16 ? sb : keep[1]; if (na + nb !== keep) sw = na + nb; sa = keep[0]; sb = keep[1]; }
  if (sofaPt) return { p: sofaPt.clone(), sa, sb, sw };
  const ra = new V3(a.pos.x, 0.84, a.pos.z).addScaledVector(la, sa === 'L' ? 0.3 : -0.3), rb = new V3(b.pos.x, 0.84, b.pos.z).addScaledVector(lb, sb === 'L' ? 0.3 : -0.3);
  return { p: ra.add(rb).multiplyScalar(0.5), sa, sb, sw };
}

/* ---------- مخزن تنعيم الشبكة: نعرض الشخص الثاني متأخر ١٢٠ ملي ثانية، ونكمّل حركته شوي إذا تأخرت الرسالة ---------- */
export class NetBuf {
  constructor(delayMs = 120) { this.d = delayMs; this.s = []; this.off = null; }
  push(ts, v, now) {
    if (!Number.isFinite(ts)) ts = now;
    const o = now - ts;
    if (this.off === null || o < this.off || o - this.off > 1500) this.off = o; else this.off += Math.min(1, o - this.off);
    const last = this.s[this.s.length - 1];
    if (last && ts <= last.ts) return false;
    v.ts = ts; v.t = ts + this.off; v.jump = !!(last && Math.hypot(v.x - last.x, v.z - last.z) > 3);
    this.s.push(v); if (this.s.length > 24) this.s.shift(); return true;
  }
  /* out: {x,z,y,ha,hp,vx,vz,v} — v سرعة المشي اللي أرسلها هو (للخطوات) */
  sample(now, out) {
    const s = this.s; if (!s.length) return null;
    const rt = now - this.d; let i = s.length - 1; while (i > 0 && s[i].t > rt) i--;
    const a = s[i], b = s[i + 1];
    if (b) {
      const span = Math.max(1, b.t - a.t), k = b.jump ? (rt >= b.t ? 1 : 0) : clamp((rt - a.t) / span, 0, 1);
      out.x = lerp(a.x, b.x, k); out.z = lerp(a.z, b.z, k); out.y = a.y + wrapA(b.y - a.y) * k;
      out.ha = a.ha == null || b.ha == null ? (b.ha ?? a.ha) : a.ha + wrapA(b.ha - a.ha) * k; out.hp = a.hp == null || b.hp == null ? (b.hp ?? a.hp) : lerp(a.hp, b.hp, k);
      out.vx = b.jump ? 0 : ((b.x - a.x) / span) * 1000; out.vz = b.jump ? 0 : ((b.z - a.z) / span) * 1000; out.ext = 0; out.v = lerp(a.v || 0, b.v || 0, k);
    } else {
      /* ما وصلت رسالة أحدث: نكمّل بنفس السرعة لين ٢٢٠ ملي ثانية ثم نوقف بنعومة */
      const pv = s[i - 1], e = clamp(rt - a.t, 0, 220) / 1000;
      let vx = 0, vz = 0; if (pv && !a.jump) { const sp = Math.max(1, a.t - pv.t) / 1000; vx = (a.x - pv.x) / sp; vz = (a.z - pv.z) / sp; }
      const fade = 1 - e / 0.44;
      out.x = a.x + vx * e * fade; out.z = a.z + vz * e * fade; out.y = a.y; out.ha = a.ha; out.hp = a.hp; out.vx = vx * (rt - a.t > 220 ? 0 : 1); out.vz = vz * (rt - a.t > 220 ? 0 : 1); out.ext = e; out.v = rt - a.t > 400 ? 0 : a.v || 0;
    }
    return out;
  }
  clear() { this.s.length = 0; this.off = null; }
}

/* ---------- قلوب صغيرة تطلع من اليدين ---------- */
let HTEX = null;
function heartTex() {
  if (HTEX) return HTEX;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.shadowColor = '#ff4d8d'; g.shadowBlur = 10; g.fillStyle = '#ff6fa3';
  g.beginPath(); g.moveTo(32, 52); g.bezierCurveTo(6, 36, 8, 12, 24, 14); g.bezierCurveTo(29, 15, 31, 19, 32, 22); g.bezierCurveTo(33, 19, 35, 15, 40, 14); g.bezierCurveTo(56, 12, 58, 36, 32, 52); g.fill();
  HTEX = new THREE.CanvasTexture(c); HTEX.colorSpace = THREE.SRGBColorSpace; return HTEX;
}
export class Hearts {
  constructor(scene) { this.scene = scene; this.list = []; }
  burst(pos, n = 4) {
    for (let i = 0; i < n; i++) {
      let s = this.list.find((x) => !x.visible);
      if (!s) { if (this.list.length >= 8) break; s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex(), transparent: true, depthWrite: false, toneMapped: false })); this.scene.add(s); this.list.push(s); }
      s.visible = true; s.position.copy(pos); s.userData = { t: -i * 0.22, x: (Math.random() - 0.5) * 0.3, z: (Math.random() - 0.5) * 0.3, y0: pos.y }; s.material.opacity = 0;
    }
  }
  update(dt) {
    for (const s of this.list) {
      if (!s.visible) continue; const u = s.userData; u.t += dt; if (u.t < 0) continue;
      const k = u.t / 1.6; if (k >= 1) { s.visible = false; continue; }
      s.position.y = u.y0 + k * 0.75; s.position.x += u.x * dt * 0.5; s.position.z += u.z * dt * 0.5;
      s.scale.setScalar(0.07 + k * 0.1); s.material.opacity = Math.sin(Math.min(1, k * 1.3) * Math.PI) * 0.95;
    }
  }
}

/* ---------- «حرّك راسك بالجوال»: اتجاه الجوال يحرك نظرتك (نستخدم الفرق بس، ما نخزن شي) ---------- */
export class Gyro {
  constructor() { this.on = false; this.dy = 0; this.dp = 0; this.prev = null; this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5)); this.q0 = new THREE.Quaternion(); this.z = new V3(0, 0, 1); this.f = new V3(); this.h = (e) => this.ev(e); }
  static ok() { return typeof window !== 'undefined' && 'DeviceOrientationEvent' in window && (navigator.maxTouchPoints || 0) > 0; }
  async start() {
    try { const D = window.DeviceOrientationEvent; if (D && typeof D.requestPermission === 'function') { const r = await D.requestPermission(); if (r !== 'granted') return false; } } catch (e) { return false; }
    this.prev = null; this.on = true; addEventListener('deviceorientation', this.h); return true;
  }
  stop() { this.on = false; removeEventListener('deviceorientation', this.h); this.prev = null; this.dy = this.dp = 0; }
  ev(e) {
    if (!this.on || e.alpha == null || e.beta == null) return;
    const d = Math.PI / 180, so = ((screen.orientation && screen.orientation.angle) || window.orientation || 0) * d;
    this.e.set(e.beta * d, e.alpha * d, -(e.gamma || 0) * d, 'YXZ'); this.q.setFromEuler(this.e); this.q.multiply(this.q1); this.q.multiply(this.q0.setFromAxisAngle(this.z, -so));
    const f = this.f.set(0, 0, -1).applyQuaternion(this.q), yaw = Math.atan2(-f.x, -f.z), pitch = Math.asin(clamp(f.y, -1, 1));
    if (!Number.isFinite(yaw) || !Number.isFinite(pitch)) return;
    if (this.prev && Math.abs(pitch) < 1.35) { this.dy += wrapA(yaw - this.prev.y); this.dp += pitch - this.prev.p; }
    this.prev = { y: yaw, p: pitch };
  }
  /* ناخذ الفرق المتجمّع بنعومة */
  take(dt) { const k = ease(18, dt), y = this.dy * k, p = this.dp * k; this.dy -= y; this.dp -= p; return { y: clamp(y, -0.5, 0.5), p: clamp(p, -0.5, 0.5) }; }
}

/* ---------- يد التحكم (جيمباد): نقرأ كل فريم ونرجع الحركة والأزرار الجديدة ---------- */
export class Pad {
  constructor() { this.prev = []; }
  read() {
    let gp = null; try { const l = navigator.getGamepads ? navigator.getGamepads() : []; for (const g of l) if (g && g.connected !== false) { gp = g; break; } } catch (e) {}
    if (!gp) { this.prev = []; return null; }
    const dz = (v) => (Math.abs(v) < 0.18 ? 0 : (v - Math.sign(v) * 0.18) / 0.82), ax = gp.axes || [], b = gp.buttons || [];
    const pr = (i) => !!(b[i] && (b[i].pressed || b[i].value > 0.5)), hit = {};
    for (let i = 0; i < Math.min(b.length, 17); i++) { const on = pr(i); if (on && !this.prev[i]) hit[i] = true; this.prev[i] = on; }
    return { mx: dz(ax[0] || 0), my: dz(ax[1] || 0), lx: dz(ax[2] || 0), ly: dz(ax[3] || 0), hit, zoom: (pr(6) ? 1 : 0) - (pr(7) ? 1 : 0) };
  }
}

/* ---------- فحص رسائل الحضور من الطرف الثاني ---------- */
export const GEST = { wave: 2.4, heart: 2.8, laugh: 2.2 };
export function cleanGest(d) {
  if (!d || typeof d.k !== 'string') return null;
  if (d.k === 'wave' || d.k === 'heart' || d.k === 'laugh') return { k: d.k };
  if (d.k === 'hug' || d.k === 'hold' || d.k === 'kiss') return { k: d.k, on: d.on ? 1 : 0 };
  if (d.k === 'bed') return { k: 'bed', on: d.on ? 1 : 0, id: typeof d.id === 'string' && /^[a-z0-9]{1,16}$/i.test(d.id) ? d.id : '' };
  return null;
}
