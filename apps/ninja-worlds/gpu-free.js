// 🧹 تنظيف ذاكرة كرت الشاشة لما نطلع من عالم (G-05): الأشكال والصور اللي استخدمها العالم تنمسح، والمشتركة تبقى.
// القواعد:
//  - الأشكال (geometry): دايماً نمسحها — لو كانت مشتركة مع العالم الجاي، three.js يرفعها من جديد أول ما تنرسم (ما ينكسر شي).
//  - المواد (material): بس اللي عليها userData.own (مسح المادة = إعادة بناء الشيدر = تعليق، فالمشتركة/المخزّنة تبقى).
//  - الصور (texture): كلها تنمسح من كرت الشاشة (الصورة نفسها تبقى بالذاكرة؛ لو رجعت تنرسم ترتفع من جديد ورا شاشة التحميل)،
//    إلا اللي عليها userData.keep (صور الأسطح والتوهج المشتركة بكل العوالم — fx.js) وصور الـ render target (ما نلمسها أبداً).
//  - عظام الشخصيات (skeleton.boneTexture) وذاكرة InstancedMesh تنمسح.
export function freeTree(root, seen) {
  if (!root) return seen;
  const sm = seen || { m: new Set(), t: new Set() };
  const tex = (t) => {
    if (!t || !t.isTexture || sm.t.has(t)) return; sm.t.add(t);
    if (t.isRenderTargetTexture || (t.userData && t.userData.keep)) return;
    t.dispose();
  };
  root.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose();
    if (o.isInstancedMesh) o.dispose();
    const ms = o.material; if (!ms) return;
    for (const m of Array.isArray(ms) ? ms : [ms]) {
      if (!m || sm.m.has(m)) continue; sm.m.add(m);
      for (const k in m) { const v = m[k]; if (v && v.isTexture) tex(v); }
      if (m.uniforms) for (const k in m.uniforms) { const u = m.uniforms[k]; if (u && u.value && u.value.isTexture) tex(u.value); }
      if (m.userData && m.userData.own) m.dispose();
    }
  });
  return sm;
}

/* الأعداء اللي ماتوا ينشالون من القائمة أثناء اللعب — نسجّل كل واحد ينولد عشان ننظفه مع العالم */
const spawned = new Set();
export function trackEnemies(enemies) {
  if (!enemies || enemies._gpuTrack) return; enemies._gpuTrack = true;
  const sp = enemies.spawn;
  enemies.spawn = function (...a) { const e = sp.apply(this, a); if (e && e.m && e.m.g) spawned.add(e.m.g); return e; };
}

/* كل شي خاص بالعالم وانحط برا level.group: الأعداء، السيارات، الشخصية اللي تكلمك، الكلاب، قواعد ومعارك، الجهة الثانية */
export function freeWorld(level, o = {}) {
  if (!level) return;
  const seen = { m: new Set(), t: new Set() }, f = (r) => r && freeTree(r, seen);
  const E = o.enemies;
  if (E) { for (const e of E.list || []) f(e.m && e.m.g); for (const g of spawned) f(g); spawned.clear(); }
  const C = o.cars; if (C) { for (const c of C.list || []) f(c.g); for (const r of C.runners || []) f(r.m); }
  if (o.npc) f(o.npc.root);
  const G = o.G || {};
  if (G.bases) f(G.bases.group);
  if (G.officers) f(G.officers.group);
  if (G.other) f(G.other.group);
  if (o.stealth) for (const d of o.stealth.dogs || []) f(d.g);
}
