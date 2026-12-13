/* 🛠️ «جزر عوالمك» (المرحلة 60.8): كل عالم سوّاه اللاعب من صفحة «اطلب عالمك» يصير جزيرة طايرة بالسما،
   عليها بوابة تدخلك عالمك. بالنص «ورشة العوالم»: ✋ «ابنِ عالمك» تفتح صفحة الطلب.
   العوالم محفوظة بنفس المتصفح بس (nw_draft_world و nw_world_<id>) — ما نرفع شي ولا نحط عوالم العملاء بالكود. */
import * as THREE from 'three';
import { glowSprite, textSprite } from './fx.js';
import { LOOKS } from './worldgen.js';
const V = THREE.Vector3;

export const SHOP = { x: 228, y: 30, z: -150 }; /* بعيد عن جزر العوالم (١٢٠–١٩٦ م) وعن جزيرة المخلوقات */
const ID_OK = /^[a-z0-9-]{1,40}$/;
const MAT = { sand: 0xe7c98f, marble: 0xe8e4f0, dark: 0x3b3552, metal: 0x8a94a6, rock: 0x8a6a55, cave: 0x34405a };

/* 📦 العوالم المحفوظة: المسودة أول، بعدها العوالم الخاصة (لين ٦) */
export function myWorlds(ls) {
  const out = [], read = (k) => { try { return ls.getItem(k); } catch (e) { return null; } };
  const push = (id, raw) => {
    if (!raw || out.length >= 6) return;
    try {
      const D = JSON.parse(raw); if (!D || !D.name) return;
      const who = String(D.for || '').trim() || 'البطل', nm = String(D.name).replace(/\{name\}/g, who).slice(0, 40);
      const look = typeof D.theme === 'string' ? D.theme : D.theme && D.theme.preset;
      out.push({ id, nm, look: LOOKS[look] ? look : 'day', draft: id === 'draft' });
    } catch (e) {}
  };
  push('draft', read('nw_draft_world'));
  let keys = []; try { for (let i = 0; i < ls.length; i++) keys.push(ls.key(i)); } catch (e) { keys = []; }
  keys.filter((k) => k && k.startsWith('nw_world_')).sort().forEach((k) => { const id = k.slice(9); if (ID_OK.test(id) && id !== 'draft') push(id, read(k)); });
  return out;
}

export function addSkyMine(K, L, S) {
  let W = []; try { W = myWorlds(localStorage); } catch (e) { W = []; }
  const C = SHOP, hooks = (L.extraHooks = L.extraHooks || []);

  /* 🛠️ الورشة: جزيرة خشب + سندان + رافعة + منارة تبان من بعيد */
  K.plat({ x: C.x, y: C.y, z: C.z, w: 20, d: 20, h: 1.6, m: 'marble', tile: 3, rockDepth: 12 });
  K.plat({ x: C.x - 4, y: C.y + 0.9, z: C.z - 3, w: 1.6, d: 0.9, h: 0.9, m: 'metal' }); /* السندان */
  K.plat({ x: C.x - 4, y: C.y + 1.3, z: C.z - 3, w: 2.4, d: 0.8, h: 0.4, m: 'metal' });
  /* 🧱 مكعبات بناء ملوّنة (ألعاب) — تقدر تطلع فوقها */
  const BL = [[5, 6, 0, 2.2, 0xef4444], [7.4, 5.6, 0, 2.2, 0x3b82f6], [6.2, 5.8, 2.2, 1.8, 0xfacc15], [4.6, 8.4, 0, 1.4, 0x22c55e]];
  const blkM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 }); blkM.userData.own = true;
  const blk = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), blkM, BL.length); blk.castShadow = true; blk.userData.nobatch = true; L.add(blk);
  const bm = new THREE.Matrix4(), bc = new THREE.Color();
  BL.forEach(([dx, dz, dy, sz, c], i) => {
    bm.makeScale(sz, sz, sz).setPosition(C.x + dx, C.y + dy + sz / 2, C.z + dz); blk.setMatrixAt(i, bm); blk.setColorAt(i, bc.setHex(c));
    K.plat({ x: C.x + dx, y: C.y + dy + sz, z: C.z + dz, w: sz, d: sz, h: sz, rock: false, hidden: true }).active = true;
  });
  blk.computeBoundingSphere();
  /* 🔨 مطرقة على السندان */
  const hg = new THREE.Group(); hg.position.set(C.x - 4, C.y + 1.62, C.z - 3); hg.rotation.y = 0.5; L.add(hg);
  const hm = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.8), new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.7, roughness: 0.35 })); hm.position.x = -0.5; hg.add(hm);
  const hh = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.4, 8), new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 })); hh.rotation.z = Math.PI / 2; hh.position.x = 0.2; hh.position.y = -0.08; hg.add(hh);
  K.crystal({ x: C.x - 6, y: C.y, z: C.z + 6, color: 0xfbbf24, s: 1.1 });
  K.brazier({ x: C.x + 6, y: C.y, z: C.z - 6, color: 0xfbbf24 });
  const beamM = new THREE.MeshBasicMaterial({ color: 0xfcd34d, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  beamM.userData.own = true;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 90, 12, 1, true), beamM);
  beam.position.set(C.x, C.y + 54, C.z); beam.userData.nobatch = true; beam.userData.keepVis = true; L.add(beam);
  const gl = glowSprite(0xfcd34d, 9, 0.7); gl.position.set(C.x, C.y + 6, C.z); L.add(gl);
  const title = textSprite('🛠️ ورشة العوالم', { scale: 1.3, glow: '#f59e0b' }); title.position.set(C.x, C.y + 5.2, C.z + 2); L.add(title);
  K.usable({ pos: new V(C.x - 4, C.y, C.z - 1.6), r: 2.2, label: '🛠️ ابنِ عالمك', use: () => {
    L.say('🛠️ نفتح صفحة «اطلب عالمك»… سوّ عالمك ويرجع هنا جزيرة!'); L.persist && L.persist();
    setTimeout(() => { location.href = '../../request.html'; }, 900);
  } });
  K.trigger({ x: C.x, y: C.y, z: C.z, r: 9, text: W.length ? `🛠️ ورشة العوالم: هذي جزر عوالمك (${W.length}) — ادخل البوابة وتلعب عالمك` : '🛠️ ورشة العوالم: ✋ «ابنِ عالمك» عند السندان، وعالمك يصير جزيرة هنا ✨' });
  hooks.push([C.x + 10, C.y + 14, C.z - 10, 14], [C.x - 10, C.y + 14, C.z + 10, 14]);

  /* 🏝️ جزيرة لكل عالم: نص دائرة حول الورشة، والبوابة تطالع الورشة */
  const N = Math.max(W.length, 3), isles = [];
  for (let i = 0; i < N; i++) {
    const a = -Math.PI * 0.42 + (i / Math.max(1, N - 1)) * Math.PI * 0.84 + Math.atan2(-C.x, -C.z) + Math.PI;
    const R = 25 + (i % 2) * 5, x = C.x + Math.sin(a) * R, z = C.z + Math.cos(a) * R, y = C.y - 4 + (i % 3) * 5;
    const w = W[i], face = Math.atan2(C.x - x, C.z - z);
    if (!w) { /* جزيرة فاضية: مكان عالمك الجاي */
      const ghost = new THREE.Mesh(new THREE.BoxGeometry(14, 0.3, 14), new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.28, depthWrite: false }));
      ghost.material.userData.own = true; ghost.position.set(x, y, z); ghost.userData.nobatch = true; L.add(ghost);
      const edge = new THREE.LineSegments(new THREE.EdgesGeometry(ghost.geometry), new THREE.LineBasicMaterial({ color: 0xfbbf24 })); edge.material.userData.own = true; ghost.add(edge);
      const t = textSprite('✨ مكان عالمك الجاي', { scale: 0.9, glow: '#f59e0b' }); t.position.set(x, y + 2.2, z); L.add(t);
      continue;
    }
    const lk = LOOKS[w.look], col = new THREE.Color(lk.art[1]);
    K.plat({ x, y, z, w: 16, d: 16, h: 1.6, m: lk.m, tile: 3, rockDepth: 10 });
    const deco = (t, dx, dz) => {
      const p = { x: x + dx, y, z: z + dz };
      if (t === 'palm') K.palm({ ...p, s: 0.9 }); else if (t === 'tree') K.tree({ ...p, s: 0.9, color: parseInt(lk.tree.slice(1), 16) });
      else if (t === 'crystal') K.crystal({ ...p, color: parseInt(lk.tree.slice(1), 16) }); else if (t === 'brazier') K.brazier(p);
      else if (t === 'monolith') K.monolith({ ...p, color: parseInt(lk.tree.slice(1), 16) }); else if (t === 'coral') K.coral({ ...p, color: parseInt(lk.tree.slice(1), 16) });
      else if (t === 'lamp') K.crystal({ ...p, color: parseInt(lk.tree.slice(1), 16), s: 0.7 });
    };
    const sx = Math.cos(face), sz = -Math.sin(face);
    deco(lk.deco[0], -sx * 5.5 - Math.sin(face) * 4, -sz * 5.5 - Math.cos(face) * 4);
    deco(lk.deco[1 % lk.deco.length], sx * 5.5 - Math.sin(face) * 4, sz * 5.5 - Math.cos(face) * 4);
    const P = K.portal({ x: x + Math.sin(face) * 2, y, z: z + Math.cos(face) * 2, rot: face + Math.PI, to: null, color: col.getHex(), label: (S.fdone && S.fdone['f-' + w.id] ? '✓ ' : '') + (w.draft ? '✏️ ' : '🌟 ') + w.nm });
    P.to = 'pw:' + w.id;
    hooks.push([x - Math.sin(face) * 7, y + 13, z - Math.cos(face) * 7, 13]);
    isles.push({ ...w, x, y, z });
  }
  /* 🌬️ تيار ريح من الساحة للورشة: تطير فيه وتوصل أسرع (نفس فكرة تيارات السباق) */
  const from = new V(30, 18, -20), to = new V(C.x - 14, C.y + 6, C.z + 8), dir = to.clone().sub(from), len = dir.length(); dir.normalize();
  const sm = new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, fog: false });
  sm.userData.own = true;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, len, 14, 1, true), sm);
  tube.position.copy(from).addScaledVector(dir, len / 2); tube.quaternion.setFromUnitVectors(new V(0, 1, 0), dir); tube.userData.nobatch = true; tube.userData.keepVis = true; L.add(tube);
  const prevWind = L.wind, tmp = new V(), wv = new V();
  L.wind = (p) => {
    const w0 = prevWind ? prevWind(p) : null;
    tmp.copy(p).sub(from); const s = tmp.dot(dir); if (s < 0 || s > len) return w0;
    const d2 = tmp.lengthSq() - s * s; if (d2 > 3.4 * 3.4) return w0;
    const k = 18 * (1 - Math.sqrt(d2) / 3.4 * 0.5), out = wv.set(dir.x * k, dir.y * k, dir.z * k);
    return w0 ? out.add(w0) : out;
  };
  L.anim.push((dt, t) => { beamM.opacity = 0.18 + Math.sin(t * 1.6) * 0.06; sm.opacity = 0.1 + Math.sin(t * 2.2) * 0.03; });
  L.skyMine = { SHOP: C, isles, worlds: W, stream: { from, to } };
}
