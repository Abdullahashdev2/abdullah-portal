// ⚡ «تجليد صلب»: شخصية مبنية من قطع كثيرة على مفاصل (رسمة لكل قطعة) تصير قطعة وحدة لكل مادة، بدون أي تغيير بالشكل.
// كل مفصل يصير «عظمة» وكل قطعة مربوطة بمفصلها بوزن ١ — فلما المفصل يلف تلف معه بالضبط مثل قبل،
// والمادة نفسها تبقى (لو تغيّر لونها بعدين يتغير مثل قبل). ~٣٠ رسمة → ~٩ (ونفسها للظل).
// ما نلمس: القطع اللي لها أبناء، المخفية (أو أبوها مخفي)، userData.keepPart، المواد المصفوفة، والقطع المجلّدة أصلاً.
import * as THREE from 'three';
import { mergeGeometries } from '../saeq-albatal/lib/utils/BufferGeometryUtils.js';

const shown = (o, root) => { for (let p = o; p && p !== root; p = p.parent) if (!p.visible) return false; return true; };
export function skinRigid(root) {
  root.updateMatrixWorld(true);
  const rootInv = root.matrixWorld.clone().invert(), groups = new Map(), _m = new THREE.Matrix4();
  root.traverse((c) => {
    if (!c.isMesh || c.isSkinnedMesh || c.isInstancedMesh || c.children.length || Array.isArray(c.material) || c.userData.keepPart || c.morphTargetInfluences || !c.parent || !shown(c, root)) return;
    const key = c.material.uuid + '|' + c.castShadow + '|' + c.receiveShadow + '|' + c.renderOrder;
    let g = groups.get(key); if (!g) groups.set(key, (g = [])); g.push(c);
  });
  const bones = [], slot = new Map(), made = [];
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const geos = list.map((c) => {
      const g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
      if (!g.attributes.normal) g.computeVertexNormals();
      const n = g.attributes.position.count; if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
      g.morphAttributes = {}; g.clearGroups(); _m.multiplyMatrices(rootInv, c.matrixWorld); g.applyMatrix4(_m);
      if (_m.determinant() < 0) for (const a of [g.attributes.position, g.attributes.normal, g.attributes.uv]) { const s = a.itemSize, A = a.array; for (let i = 0; i < n; i += 3) for (let k = 0; k < s; k++) { const t = A[i * s + k]; A[i * s + k] = A[(i + 2) * s + k]; A[(i + 2) * s + k] = t; } } /* مرآة: نقلب ترتيب المثلث */
      let b = slot.get(c.parent); if (b === undefined) { b = bones.length; bones.push(c.parent); slot.set(c.parent, b); }
      const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { si[i * 4] = b; sw[i * 4] = 1; }
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
      return g;
    });
    const big = mergeGeometries(geos, false); geos.forEach((g) => g.dispose()); if (!big) continue;
    made.push({ big, list });
  }
  if (!made.length) return 0;
  const skel = new THREE.Skeleton(bones); let n = 0; /* العكسيات تنحسب من وضعية المفاصل الحين */
  for (const { big, list } of made) {
    const c0 = list[0], sm = new THREE.SkinnedMesh(big, c0.material); sm.name = 'rigid'; sm.castShadow = c0.castShadow; sm.receiveShadow = c0.receiveShadow; sm.renderOrder = c0.renderOrder;
    root.add(sm); sm.bind(skel); sm.computeBoundingSphere(); sm.boundingSphere.radius *= 1.4; /* اليدين تتحرك: هامش للقص */
    for (const c of list) { c.removeFromParent(); c.geometry.dispose(); } n += list.length - 1;
  }
  return n;
}
