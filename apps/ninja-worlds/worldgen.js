/* ✨ «اطلب عالمك»: يحوّل اختيارات النموذج (اسم، جو، نوع المغامرة، الصعوبة، القصة) لملف عالم جاهز
   بصيغة «العالم كملف بيانات» (المرحلة ٥٥). هذي «مسودة» يلعبها صاحب الطلب على طول،
   والعالم النهائي نبنيه نحن بعد المراجعة. بدون أي استيراد عشان يشتغل بالمتصفح وبـ node. */

/* 🎨 الأجواء اللي يختار منها صاحب الطلب (أسماء بسيطة + ألوان للبطاقة) */
export const LOOKS = {
  day: { art: ['#0c4a6e', '#38bdf8', '#e0f2fe'], ico: '☀️', nm: 'نهار مشمس', m: 'sand', deco: ['palm', 'tree'], tree: '#86efac', bg: [['clouds', '#ffffff']] },
  sunset: { art: ['#3b1d2e', '#e8906a', '#ffd59e'], ico: '🌅', nm: 'غروب', m: 'sand', deco: ['palm', 'brazier'], tree: '#fdba74', bg: [['clouds', '#ffd6b0']] },
  sea: { art: ['#082f49', '#0e7490', '#67e8f9'], ico: '🌊', nm: 'جزر البحر', m: 'sand', deco: ['palm', 'coral'], tree: '#5eead4', bg: [['ocean'], ['clouds', '#ffffff']] },
  desert: { art: ['#451a03', '#d97706', '#fde68a'], ico: '🐪', nm: 'صحراء', m: 'sand', deco: ['palm', 'monolith'], tree: '#fde68a', bg: [['dunes']] },
  snow: { art: ['#64748b', '#cbd5e1', '#f8fafc'], ico: '⛄', nm: 'ثلج', m: 'marble', deco: ['tree', 'crystal'], tree: '#e0f2fe', bg: [['mountains', '#94a3b8'], ['clouds', '#f8fafc']] },
  ice: { art: ['#0c4a6e', '#7fd3ee', '#f0f9ff'], ico: '🧊', nm: 'جليد صافي', m: 'marble', deco: ['crystal', 'tree'], tree: '#bae6fd', bg: [['clouds', '#e0f2fe']] },
  night: { art: ['#020617', '#1e3a8a', '#a5b4fc'], ico: '🌙', nm: 'ليل ونجوم', m: 'dark', deco: ['lamp', 'tree'], tree: '#a5b4fc', bg: [['stars'], ['clouds', '#334155']] },
  twilight: { art: ['#1e1b4b', '#7c3aed', '#f9a8d4'], ico: '🔮', nm: 'شفق سحري', m: 'marble', deco: ['crystal', 'tree'], tree: '#f0abfc', bg: [['stars'], ['clouds', '#c4b5fd']] },
  neon: { art: ['#0f0524', '#4c1d95', '#f472b6'], ico: '🌃', nm: 'مدينة نيون', m: 'metal', deco: ['crystal', 'lamp'], tree: '#f472b6', bg: [['stars']] },
  volcano: { art: ['#1c0a04', '#9a3412', '#fb923c'], ico: '🌋', nm: 'بركان', m: 'rock', deco: ['brazier', 'monolith'], tree: '#fb923c', bg: [['clouds', '#7c2d12']] },
  canyon: { art: ['#3b1206', '#a4553a', '#ffc8a0'], ico: '🏜️', nm: 'وادي أحمر', m: 'rock', deco: ['palm', 'monolith'], tree: '#fdba74', bg: [['mountains', '#9a3412']] },
  cave: { art: ['#020409', '#0c1a2e', '#155e75'], ico: '💎', nm: 'كهف الكريستال', m: 'cave', deco: ['crystal', 'lamp'], tree: '#67e8f9', bg: [] },
};
/* 🎯 أنواع المغامرة (يختار وحدة أو أكثر) */
export const GOALS = {
  gems: { ico: '💎', nm: 'جمع جواهر' },
  climb: { ico: '🧗', nm: 'نط وتسلّق' },
  key: { ico: '🗝️', nm: 'مفتاح وباب سرّي' },
  enemies: { ico: '⚔️', nm: 'ظلال تطردها' },
};
export const LEVELS = { easy: 'سهلة 🙂', mid: 'متوسطة 😎', hard: 'صعبة 🔥' };

const clean = (s, max) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const r1 = (v) => Math.round(v * 10) / 10;

/* o = { name, forName, look, goals: [...], level, story, endMsg } ← ملف عالم (يعدّي checkWorld) */
export function genWorld(o = {}) {
  const look = LOOKS[o.look] ? o.look : 'day', L = LOOKS[look];
  const goals = Object.keys(GOALS).filter((g) => (o.goals || []).includes(g));
  if (!goals.length) goals.push('gems');
  const lv = LEVELS[o.level] ? o.level : 'easy';
  const P = { easy: { gap: 1.8, hop: 5, rise: 0.4, hops: 4, foes: 2, spd: 0.6 }, mid: { gap: 2.4, hop: 4.2, rise: 0.6, hops: 5, foes: 3, spd: 0.75 }, hard: { gap: 2.8, hop: 3.6, rise: 0.8, hops: 6, foes: 4, spd: 0.9 } }[lv];
  const who = clean(o.forName, 20), story = clean(o.story, 300), endMsg = clean(o.endMsg, 140);
  const wname = clean(o.name, 40) || (who ? 'عالم {name}' : 'عالمي الخاص');
  const m = L.m, pieces = [], missions = [];
  const add = (p) => { pieces.push(p); return p; };
  let side = 1, dn = 0;
  /* 🌳 زينة على أطراف الجزيرة (تتبدّل حسب الجو) */
  const deco = (x, y, z) => {
    const t = L.deco[dn++ % L.deco.length];
    if (t === 'lamp') add({ t: 'lamp', x, y: y + 2.6, z, color: L.tree });
    else if (t === 'brazier') add({ t: 'brazier', x, y, z });
    else if (t === 'monolith') add({ t: 'monolith', x, y, z, h: 3, color: L.tree });
    else if (t === 'palm') add({ t: 'palm', x, y, z, s: 0.85 + (dn % 3) * 0.08 });
    else if (t === 'coral') add({ t: 'coral', x, y, z, color: L.tree });
    else add({ t, x, y, z, color: L.tree, s: t === 'tree' ? 0.8 + (dn % 3) * 0.1 : 1 });
  };
  const island = (z0, y, w, d) => { add({ t: 'plat', x: 0, y, z: z0 + d / 2, w, d, h: 1.2, m }); deco(-w / 2 + 1.6, y, z0 + 2); deco(w / 2 - 1.6, y, z0 + d - 2); return z0 + d; };
  for (const [t, c] of L.bg) add(c ? { t, color: c, ...(t === 'clouds' ? { y: -26, n: 50 } : {}) } : (t === 'ocean' ? { t, y: -6 } : { t }));

  /* 🏝️ جزيرة البداية */
  let y = 0, z = island(-7, 0, 16, 14);
  add({ t: 'checkpoint', x: 0, y: 0, z: -4 });
  add({ t: 'sign', x: 0, z: 4, r: 3, text: (who ? '🌟 أهلاً {name}! ' : '🌟 ') + 'المغامرة قدّامك — امشِ لقدّام ✨' });
  add({ t: 'gem', x: -5, y: 0, z: 2 }); add({ t: 'gem', x: 5, y: 0, z: 2 });
  let mainGems = 2;

  /* 💎 جزر صغيرة تنط عليها، وعلى كل وحدة جوهرة */
  if (goals.includes('gems')) {
    for (let i = 0; i < P.hops; i++) {
      const zc = z + P.gap + P.hop / 2; y = r1(y + (i % 2 ? P.rise : 0)); side = -side;
      add({ t: 'plat', x: side * 1.6, y, z: r1(zc), w: P.hop, d: P.hop, m });
      add({ t: 'gem', x: side * 1.6, y, z: r1(zc) }); mainGems++;
      z = zc + P.hop / 2;
    }
    z = island(z + P.gap, y, 16, 12);
    add({ t: 'checkpoint', x: 0, y, z: z - 10 });
    add({ t: 'gem', x: -5.5, y, z: z - 4 }); add({ t: 'gem', x: 5.5, y, z: z - 4 }); mainGems += 2;
    missions.push({ t: 'gems', n: mainGems, text: '💎 اجمع الجواهر' });
  }

  /* 🧗 منصة تتحرك ← جزيرة ← أعمدة تطلع عليها ← قمة (علامة) ← درج ينزّلك */
  if (goals.includes('climb')) {
    const gap = 14;
    add({ t: 'moving', x: 0, y, z: r1(z + gap / 2), w: 4, d: 4, h: 0.6, m: 'wood', move: { axis: 'z', amp: r1(gap / 2 - 2.6), speed: P.spd } });
    const z0 = z + gap; z = island(z0, y, 14, 12);
    add({ t: 'checkpoint', x: 0, y, z: z0 + 2 });
    const ex = lv === 'hard' ? 0.4 : 0; let cy = y, cz = 0;
    for (let i = 0; i < 4; i++) {
      cy = r1(y + 1.1 * (i + 1)); cz = r1(z + 0.9 + i * (2.6 + ex)); const cx = i % 2 ? 1.2 : -1.2;
      add({ t: 'plat', x: cx, y: cy, z: cz, w: 2.6, d: 2.6, m, rock: false });
      if (i === 2) add({ t: 'gem', x: cx, y: cy, z: cz });
    }
    const top = { y: cy, z: r1(cz + 1.3 + 3) };
    add({ t: 'plat', x: 0, y: top.y, z: top.z, w: 6, d: 6, h: 1.2, m });
    add({ t: 'banner', x: 0, y: top.y + 2.6, z: top.z + 2.9, color: L.tree });
    missions.push({ t: 'reach', at: [0, top.y, top.z], r: 2.6, text: '🧗 اطلع للقمة' });
    /* درج ينزل من القمة لقدّام */
    const n = Math.ceil((top.y - y) / 0.3), zs = r1(top.z + 3 + n * 0.42);
    add({ t: 'stairs', x: 0, z: zs, w: 3, y0: y, y1: top.y, dir: '-z' });
    z = zs;
  }

  /* 🗝️ جزيرة المفتاح: فوق عمود، ومعها ورقة تلميح */
  if (goals.includes('key')) {
    const z0 = z + P.gap; z = island(z0, y, 18, 16);
    add({ t: 'checkpoint', x: 0, y, z: z0 + 2 });
    add({ t: 'column', x: 6, y, z: z0 + 11, h: 2.2, m: 'marble' });
    add({ t: 'key', x: 6, y: y + 2.2, z: z0 + 11, name: 'المفتاح السحري' });
    add({ t: 'note', x: -6, y, z: z0 + 9, title: 'ورقة قديمة', text: 'المفتاح فوق العمود… اقفز وخذه، الباب السرّي بآخر الطريق 🗝️' });
    add({ t: 'gem', x: -6, y, z: z0 + 13 });
    missions.push({ t: 'key', name: 'المفتاح السحري', text: '🗝️ لاقِ «المفتاح السحري»' });
  }

  /* ⚔️ ساحة الظلال */
  if (goals.includes('enemies')) {
    const z0 = z + P.gap; z = island(z0, y, 20, 18);
    add({ t: 'checkpoint', x: 0, y, z: z0 + 2 });
    const zone = [-9, 9, z0 + 1, z0 + 17];
    for (let i = 0; i < P.foes; i++) {
      const ez = z0 + 6 + (i % 2) * 6, ex = i < 2 ? (i ? 3 : -3) : (i === 2 ? -6 : 6);
      add({ t: 'enemy', x: ex, y, z: ez, kind: lv === 'hard' && i === 3 ? 'brute' : 'shadow', mission: true, path: [[ex, ez], [-ex, ez]], zone });
    }
    missions.push({ t: 'defeat', text: '⚔️ اطرد الظلال' });
  }

  /* 🏁 الجزيرة الأخيرة: باب سرّي (لو فيه مفتاح) + منارة + بوابة النهاية */
  const zf = z + P.gap;
  const zEnd = island(zf, y, 16, 18);
  add({ t: 'checkpoint', x: 0, y, z: zf + 1.5 });
  if (goals.includes('key')) add({ t: 'walls', axis: 'x', at: zf + 3.5, from: -8, to: 8, y, h: 3.5, m, doors: [{ c: 0, lock: 'المفتاح السحري' }] });
  add({ t: 'column', x: 0, y, z: zf + 10, h: 5, r: 0.8, m: 'marble' });
  add({ t: 'brazier', x: 0, y: y + 7, z: zf + 10, color: '#ffd166' });
  add({ t: 'lamp', x: -5, y: y + 2.6, z: zf + 12, color: L.tree }); add({ t: 'lamp', x: 5, y: y + 2.6, z: zf + 12, color: L.tree });
  if (endMsg) add({ t: 'sign', x: 0, z: zf + 14, r: 3, text: '💌 ' + endMsg });
  missions.push({ t: 'reach', at: [0, y, zf + 7.5], r: 3, text: '🏆 وصل للمنارة' });

  const intro = [(who ? '🌟 هذا عالم {name}!' : '🌟 هذا عالمك!')];
  if (story) intro.push(story);
  return {
    v: 1, name: wname, sub: 'مسودة من «اطلب عالمك»', tease: story ? story.slice(0, 110) : 'عالم مصنوع لك ✨', for: who, theme: look,
    spawn: [0, 0, -3, 0], killY: -14,
    story: { intro, end: endMsg || (who ? 'كفو يا {name}! خلّصت عالمك 🎉' : 'كفو! خلّصت العالم 🎉') },
    missions,
    exit: { x: 0, y, z: zEnd - 2.5, rot: Math.PI, label: '🏁 بوابة النهاية' },
    pieces,
  };
}
