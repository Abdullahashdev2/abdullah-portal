/* اللمس الحقيقي بين جسمين: كل جسم له «حجم» محسوب من جلده ولبسه (بدون الشعر)، محفوظ بإطار كل عظمة فيتحرك معها.
   منه نعرف: وين سطح جسم الثاني بالضبط (الكف ينحط عليه)، وهل نقطة داخل جسمه وكم (نطلّعها)، فما أحد يدخل بجسم الثاني */
import * as THREE from 'three';

/* القطع: عظمة البداية، العظمة اللي بعدها (نهاية القطعة)، ومجموعتها */
const SEG = [
  ['Bip01_Pelvis', 'Bip01_Spine', 't'], ['Bip01_Spine', 'Bip01_Spine1', 't'], ['Bip01_Spine1', 'Bip01_Spine2', 't'], ['Bip01_Spine2', 'Bip01_Neck', 't'],
  ['Bip01_Neck', 'Bip01_Head', 'n'], ['Bip01_Head', null, 'h'],
  ['Bip01_L_Clavicle', 'Bip01_L_UpperArm', 'c'], ['Bip01_L_UpperArm', 'Bip01_L_Forearm', 'a'], ['Bip01_L_Forearm', 'Bip01_L_Hand', 'a'], ['Bip01_L_Hand', 'Bip01_L_Finger21', 'p'],
  ['Bip01_R_Clavicle', 'Bip01_R_UpperArm', 'c'], ['Bip01_R_UpperArm', 'Bip01_R_Forearm', 'a'], ['Bip01_R_Forearm', 'Bip01_R_Hand', 'a'], ['Bip01_R_Hand', 'Bip01_R_Finger21', 'p'],
  ['Bip01_L_Thigh', 'Bip01_L_Calf', 'l'], ['Bip01_L_Calf', 'Bip01_L_Foot', 'l'], ['Bip01_L_Foot', 'Bip01_L_Toe0', 'l'],
  ['Bip01_R_Thigh', 'Bip01_R_Calf', 'l'], ['Bip01_R_Calf', 'Bip01_R_Foot', 'l'], ['Bip01_R_Foot', 'Bip01_R_Toe0', 'l'],
];
export const SEG_I = Object.fromEntries(SEG.map((s, i) => [s[0], i]));
const NT = 10, NA = 16, T0 = -0.2, T1 = 1.2, TS = (T1 - T0) / NT, AS = (Math.PI * 2) / NA;
const SKIP = /_lash$|eye|tooth|teeth|tongue/i;
const _p = new THREE.Vector3(), _l = new THREE.Vector3(), _w = new THREE.Vector3();
const _uv = new THREE.Vector2();

/* الشعر من خامة الراس: نفس قاعدة beautyHead (غامق وبرّا مربع العيون) */
function hairTest(mesh) {
  const map = mesh.material && mesh.material.map, img = map && map.image; if (!img || !mesh.geometry.attributes.uv) return null;
  try {
    const W = 128, cv = document.createElement('canvas'); cv.width = W; cv.height = W; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, W, W);
    const D = g.getImageData(0, 0, W, W).data, uv = mesh.geometry.attributes.uv, fy = map.flipY;
    return (i) => { _uv.fromBufferAttribute(uv, i); const u = _uv.x - Math.floor(_uv.x), v0 = _uv.y - Math.floor(_uv.y), v = fy ? 1 - v0 : v0;
      if (u <= 0.36 && v0 >= 0.6) return false; const k = (Math.min(W - 1, (v * W) | 0) * W + Math.min(W - 1, (u * W) | 0)) * 4; return D[k] * 0.299 + D[k + 1] * 0.587 + D[k + 2] * 0.114 < 0.15 * 255; };
  } catch (e) { return null; }
}

export class Vol {
  /* يُبنى مرة وحدة لكل جسم، من وقفته وقتها (كل نقطة بإطار عظمتها، فيبقى صحيح مهما تحركت العظمة) */
  constructor(R) {
    const B = R.bones; this.R = R; this.ok = false; this.full = false; this.S = [];
    R.obj.updateMatrixWorld(true);
    for (const [a, b, grp] of SEG) {
      const A = B[a]; if (!A) { this.S.push(null); continue; }
      const o0 = A.getWorldPosition(new THREE.Vector3()), qi0 = A.getWorldQuaternion(new THREE.Quaternion()).invert();
      let e;
      if (b && B[b]) e = B[b].getWorldPosition(new THREE.Vector3());
      else { const up = o0.clone().sub(B.Bip01_Neck.getWorldPosition(new THREE.Vector3())).normalize(); e = o0.clone().addScaledVector(up, 0.22); }
      e.sub(o0).applyQuaternion(qi0);
      const L = e.length(), u = e.clone().normalize();
      let ref = new THREE.Vector3(1, 0, 0); if (Math.abs(ref.dot(u)) > 0.8) ref.set(0, 1, 0); ref.addScaledVector(u, -ref.dot(u)).normalize();
      this.S.push({ A, grp, L, u, ref, ref2: u.clone().cross(ref), R: new Float32Array(NT * NA), o: o0.clone(), q: qi0.clone().invert(), qi: qi0, rm: 0 });
    }
    const segOf = new Map(); SEG.forEach((s, i) => { if (B[s[0]]) segOf.set(B[s[0]], i); });
    const segFor = (bone) => { for (let o = bone; o; o = o.parent) { const i = segOf.get(o); if (i !== undefined) return i; } return -1; };
    R.obj.traverse((m) => {
      if (!m.isSkinnedMesh || SKIP.test(m.name)) return; let vis = true; for (let o = m; o; o = o.parent) if (!o.visible) vis = false; if (!vis) return;
      const g = m.geometry, n = g.attributes.position.count, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, bl = m.skeleton.bones;
      const hair = m.morphTargetDictionary ? hairTest(m) : null; m.skeleton.update();
      const bs = bl.map(segFor);
      for (let i = 0; i < n; i++) {
        if (hair && hair(i)) continue;
        let bi = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; bi = si.getComponent(i, k); } }
        const s = this.S[bs[bi]]; if (!s) continue;
        m.getVertexPosition(i, _p); _p.applyMatrix4(m.matrixWorld);
        _l.copy(_p).sub(s.o).applyQuaternion(s.qi);
        const t = _l.dot(s.u) / s.L, x = _l.dot(s.ref), y = _l.dot(s.ref2), r = Math.hypot(x, y);
        const ti = Math.max(0, Math.min(NT - 1, Math.floor((t - T0) / TS))), ai = Math.floor((Math.atan2(y, x) + Math.PI) / AS) % NA, k = ti * NA + ai;
        if (r > s.R[k]) s.R[k] = r;
      }
    });
    /* البينات الفاضية: من الجيران حول نفس الحلقة، والحلقة الفاضية كلها من الحلقة اللي جنبها */
    for (const s of this.S) {
      if (!s) continue; const Rr = s.R;
      for (let ti = 0; ti < NT; ti++) { const o = ti * NA, f = Array.from(Rr.subarray(o, o + NA)); for (let a = 0; a < NA; a++) if (!f[a]) { let l = 0, r = 0; for (let j = 1; j < NA / 2 && !l; j++) l = f[(a - j + NA) % NA]; for (let j = 1; j < NA / 2 && !r; j++) r = f[(a + j) % NA]; Rr[o + a] = Math.min(l || r, r || l); } }
      /* حلقة فاضية كلها بين حلقتين فيها جلد (رؤوس الجلد هناك أوزانها لعظمة ثانية): نعبيها من اللي فوقها واللي تحتها.
         كانت تخلي شريحة كاملة من الجسم «شفافة» (أسفل الظهر بلبس الصالة): الكف يدخل فيها وما ندري */
      for (let ti = 1; ti < NT - 1; ti++) {
        if (Rr[ti * NA]) continue; let lo = ti - 1, hi = ti + 1; while (lo >= 0 && !Rr[lo * NA]) lo--; while (hi < NT && !Rr[hi * NA]) hi++; if (lo < 0 || hi >= NT) continue;
        for (let k = ti; k < hi; k++) { const f = (k - lo) / (hi - lo); for (let a = 0; a < NA; a++) Rr[k * NA + a] = Rr[lo * NA + a] + (Rr[hi * NA + a] - Rr[lo * NA + a]) * f; }
        ti = hi;
      }
      /* أول وآخر حلقة فيها جلد بقطع الجذع: خصر الرجال فيه شريحة ٧ سم بدون حجم، فاليد اللي تنحط عليه تدخل فيه.
         full = نعبيها من أقرب حلقة، وينشغل بس وقت اختيارات اليدين الجديدة (الوقفات الأصلية تبقى على نفس حجمها بالضبط) */
      if (s.grp === 't') { let lo = 0, hi = NT - 1; while (lo < NT && !Rr[lo * NA]) lo++; while (hi >= 0 && !Rr[hi * NA]) hi--; if (lo <= hi) { s.lo = lo; s.hi = hi; } }
      let sum = 0, c = 0; for (let i = 0; i < Rr.length; i++) if (Rr[i] > 0) { sum += Rr[i]; c++; } s.rm = c ? sum / c : 0;
      if (c) this.ok = true;
    }
  }
  /* كل فريم قبل الأسئلة: إطار كل عظمة الحين */
  frame() {
    for (const s of this.S) if (s) { s.A.getWorldPosition(s.o); s.A.getWorldQuaternion(s.q); s.qi.copy(s.q).invert(); }
  }
  /* نصف القطر عند t وزاوية (ناعم بين البينات، عشان ما يرجف) */
  rad(s, t, ang) {
    let ft = Math.max(0, Math.min(NT - 1.001, (t - T0) / TS - 0.5)); if (this.full && s.hi !== undefined) ft = Math.max(s.lo, Math.min(s.hi - 0.001, ft));
    const fa = (ang + Math.PI) / AS - 0.5, t0 = Math.floor(ft), a0 = Math.floor(fa), dt = ft - t0, da = fa - a0;
    const A0 = ((a0 % NA) + NA) % NA, A1 = (A0 + 1) % NA, T1i = Math.min(NT - 1, t0 + 1), Rr = s.R;
    const r00 = Rr[t0 * NA + A0], r01 = Rr[t0 * NA + A1], r10 = Rr[T1i * NA + A0], r11 = Rr[T1i * NA + A1];
    return (r00 * (1 - da) + r01 * da) * (1 - dt) + (r10 * (1 - da) + r11 * da) * dt;
  }
  /* كم النقطة p (بنصف قطر r) داخلة بالجسم: يرجع العمق (سالب = بعيدة بهالقدر) ويكتب اتجاه الطلعة بالعالم في n.
     mask: المجموعات المسموحة (حروف grp)، فاضي = الكل */
  depth(p, r, n, mask) {
    let best = -1, bs = null, bx = 0, by = 0;
    for (const s of this.S) {
      if (!s || (mask && mask.indexOf(s.grp) < 0)) continue;
      _l.copy(p).sub(s.o).applyQuaternion(s.qi); const t = _l.dot(s.u) / s.L; if (t < T0 || t > T1) continue;
      const x = _l.dot(s.ref), y = _l.dot(s.ref2), d = Math.hypot(x, y), R = this.rad(s, t, Math.atan2(y, x)); if (!(R > 0)) continue;
      const dep = R + r - d; if (dep > best || !bs) { best = dep; bs = s; bx = x; by = y; }
    }
    if (!bs) return -1;
    const d = Math.hypot(bx, by) || 1; n.copy(bs.ref).multiplyScalar(bx / d).addScaledVector(bs.ref2, by / d).applyQuaternion(bs.q);
    return best;
  }
  /* نقطة على السطح: القطعة si عند t، بالاتجاه dir (بالعالم) حول محورها. off = بعد السطح (نصف سماكة الكف) */
  surf(si, t, dir, off, out) {
    const s = this.S[si]; if (!s) return null;
    _w.copy(dir).applyQuaternion(s.qi); const x = _w.dot(s.ref), y = _w.dot(s.ref2), d = Math.hypot(x, y) || 1;
    const R = this.rad(s, t, Math.atan2(y, x)) + off;
    out.copy(s.u).multiplyScalar(t * s.L).addScaledVector(s.ref, (x / d) * R).addScaledVector(s.ref2, (y / d) * R);
    return out.applyQuaternion(s.q).add(s.o);
  }
  /* نصف قطر القطعة بالمتوسط (للذراع: كم سماكتها) */
  thick(name) { const i = SEG_I[name]; const s = i === undefined ? null : this.S[i]; return s ? s.rm : 0.04; }
}
export { SEG };
