// 🌸 «تدريب البقاء»: نفس وادي «الحياة أو الموت» الحقيقي، بس بدون متسابقين والجبل هادي
// ٧ دروس «شوف ← سوّها» من الأسهل للأصعب: صندوق ← الشنطة ← الثمر ← ماء البحيرة والسم ← النبع الصافي ← التخبّي ← المخبأ
import * as THREE from 'three';
import { w13, VALLEY as M } from './valley.js';
import { runLessons, walkTo } from './lessons.js';

const V = THREE.Vector3;
export const VT_KEY = 'nw_vtrain';
export const vtrainDone = () => { try { return localStorage.getItem(VT_KEY) === '1'; } catch (e) { return false; } };

export function vtrain(K, L, S) {
  L.train = true;
  const cfg = w13(K, L, S);
  cfg.name = 'تدريب البقاء'; cfg.sub = 'الحياة أو الموت — تعلّم قبل المباراة';
  L.restartOnDeath = false;
  const h = (x, z) => L.terrain.h(x, z);
  const SV = () => L.surv, API = () => L.survApi;
  // الشروحات الطويلة (العطش، السم…) ما نحتاجها هنا: الدروس نفسها تشرحها
  Object.assign(L.surv.tips, { thirsty: 1, hungry: 1, tired: 1, poison: 1, medFound: 1 });

  /* ---------- 📍 أماكن الدروس (من الوادي نفسه) ---------- */
  const crates = L.springCrates || [];
  const crateNear = (x, z, skip) => crates.filter((c, i) => !c.off && c !== skip && i !== 7 /* السابع فاضي */).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
  // 🏖️ حافة البحيرة: نمشي من وسطها للشرق لين نطلع من الماء
  let shoreX = M.lake.x; while (shoreX < M.lake.x + M.lake.r + 30 && h(shoreX, M.lake.z) < M.waterY + 0.3) shoreX += 0.5;
  const lakeStart = [shoreX + 9, null, M.lake.z, -Math.PI / 2], lakeEdge = { x: shoreX - 0.5, z: M.lake.z };
  const drinkU = () => (L.usables || []).find((u) => u.label === '💧 اشرب من البحيرة');
  // 🍒 أقرب شجيرة ثمر أحمر لـ«النبع»
  const bush = (L.usables || []).filter((u) => u.label === '🍒 كل من الثمر الأحمر').sort((a, b) => Math.hypot(a.pos.x, a.pos.z) - Math.hypot(b.pos.x, b.pos.z))[0];
  const bStart = bush ? (() => { const a = Math.atan2(-bush.pos.x, -bush.pos.z), x = bush.pos.x + Math.sin(a) * 7, z = bush.pos.z + Math.cos(a) * 7; return [x, null, z, a + Math.PI]; })() : [20, null, 20, 0];
  // 🕳️ «كهف الصخرة»: نمشي على طريق بابه
  const cave = (L.shelters || []).find((s) => s.name === 'كهف الصخرة');
  const caveStart = cave ? [cave.door[0].x, null, cave.door[0].z - 6, 0] : [62, null, 100, 0];
  const caveGoal = cave ? [...cave.door.map((d) => ({ x: d.x, z: d.z })), { x: cave.mx, z: cave.mz }] : [];
  const sp = M.secret;

  const tapBag = (k) => () => API() && API().bagBtn(k);
  const LESSONS = [
    { ico: '📦', name: 'الصناديق', start: [0, null, -16, 0], goal: null,
      see: 'بالنص حول «النبع» فيه صناديق. قرّب من صندوق واضغط ✋ تفتحه — تلقى ماء وأكل وضماد.', see_k: 'قرّب من صندوق واضغط E تفتحه — تلقى ماء وأكل وضماد.',
      doit: 'دورك: افتح صندوق 📦 (غير اللي انفتح)', ghost: 'actBtn',
      setup: (see, st) => { st.n0 = crates.filter((c) => c.off).length; st.c = crateNear(0, -16); },
      demo: (t, p, G, s) => { if (t < 0.6) return {}; s.c = s.c || crateNear(0, -16); if (!s.c) return { done: true }; if (s.c.off) { s.w = (s.w || 0) + 1; return s.w > 150 ? { done: true } : {}; }
        const m = walkTo(p, G, { x: s.c.x, z: s.c.z }, 1.2); if (m) return m; return (s.k = (s.k || 0) + 1) % 40 === 1 ? { actP: true, tap: 'actBtn' } : {}; },
      check: (p, st) => crates.filter((c) => c.off).length > st.n0 },
    { ico: '🎒', name: 'الشنطة', start: [0, null, -16, 0], goal: null, maxT: 5,
      see: 'اللي تلقاه ينحط بالشنطة 🎒 تحت الأشرطة. جعت؟ (شريط 🍖) اضغط على الأكل 🍞 وتاكل.',
      doit: 'دورك: شريط 🍖 نازل… اضغط 🍞 بالشنطة وكُل', ghost: tapBag('food'),
      setup: (see, st) => { const s = SV(); s.hunger = 28; if (!s.inv.food) API().give('food'); st.h0 = s.hunger; },
      demo: (t) => { if (t > 1.2 && t < 1.25) return { tap: tapBag('food') }; if (t > 1.6 && !SV()._ate) { SV()._ate = 1; API().use('food'); } if (t > 3.2) { SV()._ate = 0; return { done: true }; } return {}; },
      check: (p, st) => SV().hunger >= st.h0 + 30 },
    { ico: '🍒', name: 'الأكل من الطبيعة', start: bStart, goal: null,
      see: 'الشجيرات فيها ثمر. 🍒 الأحمر آمن ويشبعك… بس 🫐 البنفسجي فيه سم! قرّب من الأحمر واضغط ✋.', see_k: 'قرّب من الثمر الأحمر واضغط E. (البنفسجي فيه سم!)',
      doit: 'دورك: كُل من الثمر الأحمر 🍒', ghost: 'actBtn',
      setup: (see, st) => { SV().hunger = 40; st.h0 = 40; },
      demo: (t, p, G, s) => { if (t < 0.6 || !bush) return {}; if (SV().hunger > 45) { s.w = (s.w || 0) + 1; return s.w > 150 ? { done: true } : {}; }
        const m = walkTo(p, G, bush.pos, 1.4); if (m) return m; return (s.k = (s.k || 0) + 1) % 40 === 1 ? { actP: true, tap: 'actBtn' } : {}; },
      check: (p, st) => SV().hunger >= st.h0 + 10 },
    { ico: '☠️', name: 'ماء البحيرة', start: lakeStart, goal: null, maxT: 14,
      see: 'ماء البحيرة حلو… بس فيه سم! شوف العروق البنفسجية حول الشاشة. الدواء 💊 من الشنطة يشيل السم.', see_k: 'ماء البحيرة فيه سم (العروق البنفسجية). الدواء 💊 من الشنطة يشيله.',
      doit: 'دورك: أنت مسموم ☠️ — اضغط 💊 بالشنطة واشرب الدواء', ghost: tapBag('med'),
      setup: (see) => { const s = SV(); s.thirst = 45; if (see) { s.poison = 0; s.poisoned = false; } else { s.poison = Math.max(s.poison, 45); s.poisoned = true; } if (!s.inv.med) API().give('med'); },
      demo: (t, p, G, s) => { if (t < 0.6) return {}; const S2 = SV();
        if (!s.drank) { const u = drinkU(); if (u && !u.off) { if ((s.k = (s.k || 0) + 1) % 40 === 1) return { actP: true, tap: 'actBtn' }; if (S2.poison > 0) { s.drank = t; } return {}; } return walkTo(p, G, lakeEdge, 0.3) || {}; }
        if (t - s.drank > 2.6 && !s.cured) { if (!s.tapT) { s.tapT = t; return { tap: tapBag('med') }; } if (t - s.tapT > 0.45) { s.cured = t; API().use('med'); } }
        return s.cured && t - s.cured > 1.8 ? { done: true } : {}; },
      check: () => SV().poison <= 0 },
    { ico: '🌿', name: 'النبع الصافي', start: [sp.x, null, sp.z - 11, 0], goal: null,
      see: 'الغزلان تعرف مكان «النبع السري»: ماء صافي بين الصخور، الوحيد اللي ما فيه سم. قرّب واضغط ✋ تشرب وتعبّي قنينة.', see_k: 'قرّب من النبع الصافي واضغط E تشرب وتعبّي قنينة.',
      doit: 'دورك: اشرب من النبع الصافي 💙', ghost: 'actBtn',
      setup: () => { SV().thirst = 35; },
      demo: (t, p, G, s) => { if (t < 0.6) return {}; if (SV().thirst > 99) { s.w = (s.w || 0) + 1; return s.w > 150 ? { done: true } : {}; }
        const m = walkTo(p, G, { x: sp.x, z: sp.z }, sp.r + 1.2); if (m) return m; return (s.k = (s.k || 0) + 1) % 40 === 1 ? { actP: true, tap: 'actBtn' } : {}; },
      check: () => SV().thirst > 99 },
    { ico: '🌾', name: 'التخبّي', start: [-38, null, 42, 0.6], goal: null, idleT: 14,
      see: 'فيه متسابقين يدوّرونك! انبطح 🌾 ولا تتحرك — شريط العين 👁️ يصير أخضر (ما يشوفونك).', see_k: 'اضغط Z تنبطح ولا تتحرك — شريط العين 👁️ يصير أخضر.',
      doit: 'دورك: انبطح واثبت لين يصير شريط العين أخضر 👁️', ghost: 'proneBtn',
      demo: (t, p) => { if (t > 1 && !p.prone && t < 1.1) return { proneP: true, tap: 'proneBtn' }; if (t > 4.5) return { done: true }; return {}; },
      check: (p, st) => { const v = L.hideState ? L.hideState.vis : 1; st.hold = v < 0.35 ? (st.hold || 0) + 1 / 120 : 0; return st.hold > 1.2; } },
    { ico: '🕳️', name: 'المخبأ', start: caveStart, goal: cave ? [cave.mx, null, cave.mz] : null, maxT: 14,
      see: 'لما الجبل يغضب 🌋 اركض لمخبأ (فيه ٣: ورا الشلال، «كهف الصخرة»، «سرداب الأطلال»). لما يطلع «✅ أنت بأمان» أنت داخله.',
      doit: 'دورك: ادخل «كهف الصخرة» ووصل للحلقة 🟡', ghost: 'joy',
      demo: (t, p, G, s) => { if (t < 0.6) return {}; s.i = s.i || 0; const tg = caveGoal[s.i]; if (!tg) return {}; const m = walkTo(p, G, tg, 0.9); if (!m) { s.i++; return {}; } return m; },
      check: (p) => !!(L.volcano && L.volcano.safe) && Math.hypot(p.pos.x - cave.mx, p.pos.z - cave.mz) < 2.5 },
  ];

  const run = runLessons(L, {
    lessons: LESSONS, key: VT_KEY, skipTo: 'w13', noHurt: true,
    intro: { id: 'vtrain_intro', ico: '🌸', title: '«تدريب البقاء» قبل «الحياة أو الموت»', short: '🌸 تدريب البقاء: شوف ← سوّها',
      lines: ['هذا نفس الوادي الحقيقي، بس بدون متسابقين والجبل هادي.', '٧ دروس قصيرة: الصناديق، الشنطة، الأكل، الماء المسموم، النبع الصافي، التخبّي، والمخبأ.', '👀 شوف أول، وبعدين 🎮 دورك. وتقدر تتخطّاه بأي وقت.'] },
    end: { title: '🏁 جاهز لـ«الحياة أو الموت»!', text: 'تعرف الحين كيف تعيش بالوادي: صناديق، أكل، ماء صافي، دواء، تخبّي، ومخبأ. ابدأ المباراة لما تكون جاهز!', btn: '🏁 ابدأ المباراة', to: 'w13' },
    onBegin: (i) => { const s = SV(); if (i !== 3) { s.poison = 0; s.poisoned = false; } s.energy = 100; if (i > 4) s.thirst = Math.max(s.thirst, 70); }, /* السم بس بدرسه */
  });
  L.vtrain = run;
  return cfg;
}
