/* 📄 المرحلة ٥٥: «العالم كملف بيانات» — المحرّك يبني العالم من ملف JSON (بدون كود)
   هذا قلب «مصنع العوالم»: Claude يكتب الملف من طلب العميل، والفاحص (worldcheck.js) يتأكد منه، وهذا يبنيه.
   الرابط: apps/ninja-worlds/?w=<اسم الملف>  ← يقرأ data/<اسم>.json */
import * as THREE from 'three';
import { glowSprite } from './fx.js';
import { checkWorld } from './worldcheck.js';

const V = THREE.Vector3;
const hex = (s, d) => (typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s) ? parseInt(s.slice(1), 16) : d);
/* 🎨 الأجواء الجاهزة (مأخوذة من عوالمنا) — الملف يختار اسم بس */
export const THEME = {
  day: { sky: { elev: 26, azim: 160, turb: 5, ray: 1.4, mie: 0.004, mieG: 0.8 }, exposure: 0.5, env: 0.3, fog: [0xb4cbe6, 0.0035], sun: [0xfff1d6, 2.8], hemi: [0xcfe8ff, 0x6b5a4a, 0.9], music: 'hub', motes: 0xfff1c1, art: ['#0c4a6e', '#38bdf8', '#e0f2fe'] },
  dusk: { sky: { elev: 5, azim: 195, turb: 9, ray: 2.6, mie: 0.006, mieG: 0.86 }, exposure: 0.5, env: 0.35, fog: [0xd99a74, 0.0055], sun: [0xffc58a, 3.2], hemi: [0xffd8b0, 0x40304a, 0.75], music: 'w1', motes: 0xffd59a, art: ['#1c1917', '#b45309', '#fde68a'] },
  twilight: { sky: { elev: 1.2, azim: 120, turb: 12, ray: 3.5, mie: 0.01, mieG: 0.9 }, exposure: 0.5, env: 0.45, fog: [0x5a4a8a, 0.005], sun: [0xffb8e0, 2.2], hemi: [0xb7a6ff, 0x2a2440, 0.95], music: 'w2', motes: 0xf0abfc, art: ['#1e1b4b', '#7c3aed', '#f9a8d4'] },
  desert: { sky: { elev: 30, azim: 230, turb: 7, ray: 1.2, mie: 0.005, mieG: 0.85 }, exposure: 0.48, env: 0.35, fog: [0xe6c08a, 0.0042], sun: [0xfff0d0, 3.4], hemi: [0xffe8c4, 0x7a5a3a, 0.8], music: 'w3', motes: 0xfde68a, art: ['#451a03', '#d97706', '#fde68a'] },
  sea: { sky: { elev: 42, azim: 140, turb: 3, ray: 1, mie: 0.003, mieG: 0.8 }, exposure: 0.5, env: 0.4, fog: [0xa8e0f0, 0.004], sun: [0xfffaf0, 3.2], hemi: [0xd6f6ff, 0x3a6a6a, 0.9], music: 'w4', motes: 0xa5f3fc, art: ['#082f49', '#0e7490', '#67e8f9'] },
  night: { sky: { elev: -3, azim: 200, turb: 2, ray: 0.6, mie: 0.002, mieG: 0.8 }, exposure: 0.6, env: 0.5, fog: [0x0d1530, 0.011], sun: [0x9db4ff, 1.5], hemi: [0x4a5a8a, 0x0a0a14, 0.75], music: 'w5', motes: 0xa5b4fc, art: ['#020617', '#1e3a8a', '#a5b4fc'] },
  volcano: { sky: { elev: 4, azim: 180, turb: 20, ray: 0.4, mie: 0.02, mieG: 0.95 }, exposure: 0.5, env: 0.3, fog: [0x3a140c, 0.011], sun: [0xff9a5a, 2.4], hemi: [0xff8a5a, 0x2a0a05, 0.75], music: 'w6', motes: 0xfb923c, art: ['#1c0a04', '#9a3412', '#fb923c'] },
  storm: { sky: { elev: 2, azim: 200, turb: 20, ray: 0.3, mie: 0.02, mieG: 0.9 }, exposure: 0.62, env: 0.45, fog: [0x0b1218, 0.014], sun: [0x9fb8d0, 1.3], hemi: [0x7d8fa3, 0x2a2f36, 1.55], music: 'w7', motes: 0x9fb8c9, art: ['#020617', '#1e293b', '#64748b'] },
  neon: { sky: { elev: -2, azim: 200, turb: 3, ray: 0.5, mie: 0.004, mieG: 0.8 }, exposure: 0.78, env: 0.45, fog: [0x1a1033, 0.0055], sun: [0xc4b5fd, 1.2], hemi: [0x7c6fd0, 0x120a24, 1.0], music: 'w5', motes: 0xf472b6, art: ['#0f0524', '#4c1d95', '#f472b6'] },
  sunset: { sky: { elev: 1.5, azim: 180, turb: 8, ray: 2.2, mie: 0.012, mieG: 0.85 }, exposure: 0.62, env: 0.6, fog: [0xe8906a, 0.0032], sun: [0xffb070, 2.6], hemi: [0xffc9a0, 0x6b4a32, 1.1], music: 'w1', motes: 0xffd59e, art: ['#3b1d2e', '#e8906a', '#ffd59e'] },
  ice: { sky: { elev: 50, azim: 140, turb: 2, ray: 1, mie: 0.003, mieG: 0.8 }, exposure: 0.55, env: 0.45, fog: [0x7fd3ee, 0.004], sun: [0xfffaf0, 3.0], hemi: [0xd6f6ff, 0x2a5a6a, 1.0], music: 'w2', motes: 0xe0f2fe, art: ['#0c4a6e', '#7fd3ee', '#f0f9ff'] },
  snow: { sky: { elev: 18, azim: 160, turb: 10, ray: 0.6, mie: 0.01, mieG: 0.8 }, exposure: 0.62, env: 0.7, fog: [0xd7e3ee, 0.012], sun: [0xf8fbff, 2.2], hemi: [0xe8f1ff, 0x8a9bb0, 1.3], music: 'w2', motes: 0xffffff, art: ['#64748b', '#cbd5e1', '#f8fafc'] },
  canyon: { sky: { elev: 5, azim: 200, turb: 9, ray: 2.6, mie: 0.014, mieG: 0.86 }, exposure: 0.6, env: 0.55, fog: [0xa4553a, 0.0075], sun: [0xffa56b, 2.7], hemi: [0xffc8a0, 0x4a3524, 1.15], music: 'w3', motes: 0xfdba74, art: ['#3b1206', '#a4553a', '#ffc8a0'] },
  cave: { sky: { elev: -12, azim: 180, turb: 2, ray: 0.3, mie: 0.002, mieG: 0.8 }, exposure: 1.0, env: 0.12, fog: [0x05080f, 0.022], sun: [0x8ea2ff, 0.6], hemi: [0x5a7fa8, 0x0b0d14, 1.35], music: 'w14', motes: 0x67e8f9, art: ['#020409', '#0c1a2e', '#155e75'] },
};
const ETYPE = { shadow: undefined, archer: 'archer', brute: 'brute', guard: 'guard' };

/* يرجّع دالة عالم (K, L, S) ← cfg بنفس شكل باقي العوالم */
export function buildWorld(D, id) {
  const errs = checkWorld(D); if (errs.length) throw new Error('ملف العالم فيه أخطاء: ' + errs[0]);
  const who = (D.for || '').trim(), T = (s) => String(s || '').replace(/\{name\}/g, who || 'البطل');
  const thName = typeof D.theme === 'string' ? D.theme : D.theme.preset, th = THEME[thName];
  return (K, L, S) => {
    const cfg = {
      id, name: T(D.name), sub: T(D.sub || 'عالم خاص'), music: D.music && /^(hub|w[1-7]|w14)$/.test(D.music) ? D.music : th.music, killY: D.killY ?? -14, motes: th.motes, shardTotal: 0, batch: true, data: true,
      sky: { ...th.sky }, exposure: th.exposure, env: th.env, fog: [hex(D.theme.fog, th.fog[0]), th.fog[1]], sun: [hex(D.theme.sun, th.sun[0]), th.sun[1]], hemi: [...th.hemi],
      spawn: { pos: new V(D.spawn[0], D.spawn[1], D.spawn[2]), yaw: D.spawn[3] || 0 },
    };
    const gems = [], gemM = new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x0891b2, emissiveIntensity: 0.9, metalness: 0.4, roughness: 0.2 }), gemG = new THREE.OctahedronGeometry(0.32, 0);
    gemM.userData.own = true;
    const zoneOf = (p) => { if (p.zone) return { x0: p.zone[0], x1: p.zone[1], z0: p.zone[2], z1: p.zone[3] }; const pts = (p.path || []).concat([[p.x, p.z]]); const xs = pts.map((q) => q[0]), zs = pts.map((q) => q[1]); return { x0: Math.min(...xs) - 5, x1: Math.max(...xs) + 5, z0: Math.min(...zs) - 5, z1: Math.max(...zs) + 5 }; };
    const col = (p, d) => hex(p.color, d);
    let first = true;
    for (const p of D.pieces) {
      const o = { ...p }; delete o.t;
      if (o.color != null) o.color = col(p, undefined);
      switch (p.t) {
        case 'plat': case 'wall': { const b = (p.t === 'wall' ? K.wall : K.plat)({ rock: p.t === 'plat' && p.rock !== false && (p.h ?? 1) < 4 && p.m !== 'wood' && p.m !== 'metal', ...o }); break; }
        case 'moving': K.plat({ ...o, move: { axis: p.move ? p.move.axis : 'x', amp: p.move ? p.move.amp : 3, speed: p.move ? p.move.speed : 1, phase: p.move && p.move.phase || 0 } }); break;
        case 'slab': K.slab(o); break;
        case 'stairs': K.stairs(o); break;
        case 'walls': K.wallLine({ axis: p.axis === 'z' ? 'z' : 'x', at: p.at, from: p.from, to: p.to, y: p.y || 0, h: p.h || 3.5, m: p.m || 'metal', doors: (p.doors || []).map((d) => ({ c: d.c, lock: d.lock || null, open: !!d.open && !d.lock })) }); /* open = فتحة بدون باب */ break;
        case 'column': K.column(o); break; case 'arch': K.arch(o); break; case 'tree': K.tree(o); break; case 'palm': K.palm(o); break;
        case 'crystal': K.crystal(o); break; case 'brazier': K.brazier(o); break; case 'banner': K.banner(o); break; case 'monolith': K.monolith(o); break;
        case 'lamp': K.lamp(o); break; case 'crates': K.crates(o); break; case 'container': K.container(o); break; case 'coral': K.coral(o); break; case 'kelp': K.kelp(o); break;
        case 'railing': K.railing(o); break; case 'locker': K.locker({ x: p.x, y: p.y || 0, z: p.z, rot: p.rot || 0 }); break;
        case 'spikes': K.spikes(o); break; case 'blade': K.blade(o); break; case 'geyser': K.geyser(o); break; case 'bar': K.bar(o); break;
        case 'mountains': K.mountains(o); break; case 'clouds': K.clouds(o); break; case 'stars': K.stars(p.n || 1800); break; case 'dunes': K.dunes(o); break; case 'floaters': K.floaters(o); break;
        case 'ocean': K.ocean(o); break; case 'rain': K.rain(); break;
        case 'checkpoint': { const c = K.checkpoint(p.x, p.y, p.z, p.yaw || 0); if (first) { c.on = true; first = false; } break; }
        case 'note': K.note({ x: p.x, y: p.y, z: p.z, title: T(p.title || 'ورقة'), text: T(p.text) }); break;
        case 'sign': K.trigger({ x: p.x, y: p.y || 0, z: p.z, r: p.r || 3, text: T(p.text) }); break;
        case 'key': K.keycard({ x: p.x, y: p.y, z: p.z, name: p.name }); break;
        case 'enemy': K.enemy({ x: p.x, y: p.y, z: p.z, type: ETYPE[p.kind || 'shadow'], path: p.path, zone: zoneOf(p), mission: !!p.mission }); break;
        case 'gem': { const m = new THREE.Mesh(gemG, gemM); m.position.set(p.x, p.y + 0.8, p.z); m.userData.dyn = true; L.add(m); const gl = glowSprite(0x67e8f9, 1.4, 0.55); m.add(gl); gems.push({ m, pos: m.position.clone(), got: false }); break; }
      }
    }
    if (!D.pieces.some((p) => p.t === 'checkpoint')) K.checkpoint(cfg.spawn.pos.x, cfg.spawn.pos.y, cfg.spawn.pos.z, cfg.spawn.yaw).on = true;
    /* 🏁 بوابة النهاية: تنفتح لما تخلص كل المهام */
    const missions = (D.missions || []).map((m) => ({ ...m, done: false }));
    const exit = K.portal({ x: D.exit.x, y: D.exit.y, z: D.exit.z, rot: D.exit.rot || 0, to: 'hub', label: T(D.exit.label || '🏁 النهاية'), color: 0x22d3ee, active: !missions.length });
    /* 🎯 شريط المهمة الحالية */
    const hud = document.createElement('div'); hud.id = 'dataHud';
    hud.style.cssText = 'position:fixed;z-index:6;top:calc(54px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);display:flex;gap:6px;align-items:center;font:800 12px system-ui,Tahoma,sans-serif;color:#fff;direction:rtl;background:#0b1624cc;border:1px solid #67e8f955;border-radius:12px;padding:3px 10px;white-space:nowrap;text-shadow:0 1px 2px #000;pointer-events:none';
    document.body.appendChild(hud); (L.onDispose = L.onDispose || []).push(() => hud.remove());
    const g0 = () => L.player && L.player.g;
    let gotGems = 0, cur = 0, allDone = !missions.length;
    const mText = (m) => {
      if (m.t === 'gems') return (m.text ? T(m.text) : '💎 اجمع ' + m.n + ' جواهر') + ' (' + Math.min(gotGems, m.n) + '/' + m.n + ')';
      if (m.t === 'reach') return m.text ? T(m.text) : '🚩 وصل للعلامة المضيئة';
      if (m.t === 'key') return m.text ? T(m.text) : '🗝️ لاقِ «' + m.name + '»';
      const all = foes(); return (m.text ? T(m.text) : '⚔️ اهزم الأعداء') + ' (' + all.filter(down).length + '/' + all.length + ')';
    };
    const foes = () => { const g = g0(); return g ? g.enemies.list.filter((e) => e.def && e.def.mission) : []; };
    const down = (e) => !e.alive || e.st === 'sleep';
    /* علامة «وصل هنا»: عمود نور */
    const beacon = new THREE.Group(); beacon.userData.dyn = true; beacon.visible = false; L.add(beacon);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 14, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
    beam.material.userData.own = true; beam.position.y = 7; beacon.add(beam); beacon.add(glowSprite(0xfde047, 3, 0.7));
    const setBeacon = () => { const m = missions[cur]; beacon.visible = !!(m && m.t === 'reach'); if (beacon.visible) beacon.position.set(m.at[0], m.at[1], m.at[2]); };
    setBeacon();
    const finish = () => { allDone = true; exit.setActive(true); L.sfx && L.sfx('win'); L.say && L.say('🏁 خلّصت كل المهام! بوابة النهاية انفتحت ✨'); };
    L.anim.push((dt, t) => {
      const P = L.player && L.player.pos; if (!P) return;
      for (const G of gems) if (!G.got) { G.m.rotation.y += dt * 2; G.m.position.y = G.pos.y + Math.sin(t * 2 + G.pos.x) * 0.12; if (Math.hypot(P.x - G.pos.x, P.z - G.pos.z) < 1.2 && Math.abs(P.y + 0.8 - G.pos.y) < 1.4) { G.got = true; G.m.visible = false; gotGems++; L.sfx && L.sfx('coin'); const g = g0(); g && g.addCoins(3, G.pos); L.emit && L.emit(G.pos, { color: 0x67e8f9, count: 16, speed: 3, life: 0.5, size: 0.2 }); } }
      if (!allDone) {
        const m = missions[cur];
        if (m.t === 'gems') m.done = gotGems >= m.n;
        else if (m.t === 'reach') m.done = Math.hypot(P.x - m.at[0], P.z - m.at[2]) < (m.r || 3) && Math.abs(P.y - m.at[1]) < 3;
        else if (m.t === 'key') m.done = !!(L.keys && L.keys[m.name]);
        else if (m.t === 'defeat') { const f = foes(); m.done = f.length > 0 && f.every(down); }
        if (m.done) { cur++; L.sfx && L.sfx('gate'); if (cur >= missions.length) finish(); else { L.say && L.say('✅ تمّت! المهمة الجاية: ' + mText(missions[cur])); setBeacon(); } }
      }
      hud.textContent = allDone ? '🏁 روح لبوابة النهاية' : '🎯 ' + (cur + 1) + '/' + missions.length + ' — ' + mText(missions[cur]);
    });
    /* 📖 القصة أول ما تدخل + جايزة النهاية */
    let told = false;
    L.anim.push(() => { if (told || !L.guide) return; told = true; const lines = (D.story && D.story.intro || []).map(T); missions.forEach((m, i) => lines.push((i + 1) + ') ' + mText(m))); if (lines.length) L.guide({ id: id + '-intro', ico: '📖', title: cfg.name, lines: lines.slice(0, 10) }); });
    L.onExit = () => {
      const g = g0(); S.fdone = S.fdone || {}; const firstWin = !S.fdone[id]; S.fdone[id] = true;
      if (g) { g.addCoins(firstWin ? 60 : 15, L.player.pos.clone().add(new V(0, 1.5, 0))); g.banner && g.banner('🏁 ' + cfg.name, T(D.story && D.story.end || 'خلّصت العالم! 🎉')); g.persist && g.persist(); }
      setTimeout(() => L.go && L.go('hub'), 2600);
    };
    L.dataGems = gems; L.dataMissions = missions;
    return cfg;
  };
}
