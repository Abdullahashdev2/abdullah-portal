// 🌿 «استكشاف الوادي»: نفس «وادي الأزهار» بدون سباق ولا متسابقين ولا بركان
// تمشي على راحتك، تكتشف أماكن الوادي الحلوة وأسراره، والوقت يمشي (شروق، غروب، ليل بنجوم) مثل رحلة طبيعة.
// الجوع والعطش موجودين بس بطيئين، وما يضرّونك: هذا وضع راحة.
import { w13, VALLEY as M } from './valley.js';
import { addPhotoMode } from './photo.js';

export function vexplore(K, L, S) {
  L.train = true; L.explore = true;
  const cfg = w13(K, L, S);
  cfg.name = 'استكشاف الوادي'; cfg.sub = 'بدون سباق: امشِ واكتشف وارتاح';
  L.restartOnDeath = false;
  if (L.calm) return cfg; /* 🌿 تأمّل: بدون عدّاد أماكن ولا رسايل */
  if (L.surv && L.surv.tips) Object.assign(L.surv.tips, { thirsty: 1, hungry: 1, tired: 1 });
  const h = (x, z) => L.terrain.h(x, z);

  /* ---------- 🗺️ أماكن تكتشفها (كل مكان حلو بالوادي) ---------- */
  const hint = (name) => ((L.mapApi && L.mapApi.hints) || []).find((x) => x.name === name);
  const eagle = hint('صخرة النسر'), under = hint('صندوق تحت الماء');
  const SPOTS = [
    { ico: '🏞️', name: 'الشلال', x: M.fall.x + 9, z: M.fall.z, r: 12, text: 'الماء ينزل من فوق الجرف… وفيه كهف ورا الشلال' },
    { ico: '💧', name: 'الكهف ورا الشلال', x: M.fall.x - 5, z: M.fall.z, r: 4, text: 'دخلت ورا الماء! المكان يضوي أزرق' },
    { ico: '🏔️', name: 'فوق الجرف', x: M.cliffX - 14, z: M.ramp, r: 14, y: 12, text: 'الوادي كله تحتك… شوف البحيرة والشلال من فوق' },
    { ico: '🌊', name: 'البحيرة الزرقاء', x: M.lake.x + M.lake.r * 0.7, z: M.lake.z, r: 16, text: 'أكبر بحيرة بالوادي. تقدر تسبح فيها' },
    { ico: '🌿', name: 'النبع السري', x: M.secret.x, z: M.secret.z, r: 6, text: 'النبع المخفي… ماءه صافي ونظيف' },
    { ico: '🏛️', name: 'الأطلال القديمة', x: M.ruins.x, z: M.ruins.z, r: 16, text: 'أعمدة قديمة… مين كان عايش هنا؟' },
    { ico: '🌼', name: 'المرج الذهبي', x: M.meadow.x, z: M.meadow.z, r: 30, text: 'بحر ورد أصفر… والفراشات حولك' },
    { ico: '🪨', name: 'كهف الصخرة', x: M.rockCave.x, z: M.rockCave.z, r: 9, text: 'كهف صغير تحت صخرة كبيرة' },
    { ico: '🌋', name: 'سفح جبل الرماد', x: M.volcano.x, z: M.volcano.z - M.volcano.r * 0.62, r: 16, text: 'الجبل نايم اليوم… وفوقه دخان خفيف' },
    ...(eagle ? [{ ico: '🦅', name: 'صخرة النسر', x: eagle.x, z: eagle.z, r: 5, y: 3, text: 'تسلّقت أعلى صخرة! فوقها صندوق' }] : []),
    ...(under ? [{ ico: '🤿', name: 'الكنز تحت البحيرة', x: under.x, z: under.z, r: 6, text: 'غصت لين القاع… ولقيت صندوق!' }] : []),
  ];
  const KEY = 'nw_vexplore';
  let found = {}; try { found = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { found = {}; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(found)); } catch (e) {} };

  /* ---------- 🔎 عدّاد صغير فوق: كم مكان اكتشفت ---------- */
  const pill = document.createElement('div'); pill.id = 'vxPill';
  pill.style.cssText = 'position:fixed;top:calc(env(safe-area-inset-top,0px) + 58px);left:50%;transform:translateX(-50%);z-index:30;background:rgba(10,30,20,.55);color:#ecfdf5;font:600 13px system-ui,sans-serif;padding:5px 12px;border-radius:999px;backdrop-filter:blur(6px);pointer-events:none;white-space:nowrap;transition:opacity .4s';
  document.body.appendChild(pill);
  const paint = () => { const n = SPOTS.filter((s) => found[s.name]).length; pill.textContent = n >= SPOTS.length ? `🌿 اكتشفت الوادي كله! ${n}/${SPOTS.length}` : `🌿 أماكن الوادي: ${n}/${SPOTS.length}`; };
  paint();
  (L.onDispose = L.onDispose || []).push(() => pill.remove());

  /* ---------- كل إطار: هل وصلت مكان جديد؟ ---------- */
  let chk = 0;
  L.anim.push((dt) => {
    if ((chk -= dt) > 0) return; chk = 0.25;
    const tt = document.getElementById('toast'); pill.style.opacity = tt && tt.classList.contains('on') ? '0' : '1'; /* ما يغطي الرسائل */
    const P = L.P; if (!P) return;
    for (const s of SPOTS) {
      if (found[s.name]) continue;
      const d = Math.hypot(P.pos.x - s.x, P.pos.z - s.z); if (d > s.r) continue;
      if (s.y && P.pos.y < h(s.x, s.z) + s.y - 4 && s.name !== 'الكنز تحت البحيرة') continue;
      found[s.name] = 1; save(); paint();
      L.say && L.say(`${s.ico} اكتشفت «${s.name}»: ${s.text}`);
      L.snd && L.snd.sting ? L.snd.sting('bellup', 0.5) : L.sfx && L.sfx('checkpoint');
      if (SPOTS.every((x) => found[x.name])) setTimeout(() => L.say && L.say('🏆 لفّيت الوادي كله! تقدر تكمل تتمشّى وترتاح هنا متى ما تبي'), 2600);
    }
  });

  /* ---------- 📷 وضع التصوير ---------- */
  addPhotoMode(L, { title: 'وادي الأزهار' });

  /* ---------- ترحيب مرة وحدة ---------- */
  setTimeout(() => L.guide && L.guide({ id: 'vexplore_intro', ico: '🌿', title: 'استكشاف الوادي', short: '🌿 امشِ واكتشف أماكن الوادي',
    lines: ['هنا ما فيه سباق ولا متسابقين، والجبل نايم.', `بالوادي ${SPOTS.length} أماكن حلوة تكتشفها: الشلال وكهفه، البحيرة، النبع السري، الأطلال، المرج الذهبي…`, '🗺️ الخريطة تتعبّى وأنت تمشي. والوقت يمشي: تشوف الغروب والنجوم.', '😌 الجوع والعطش بطيئين وما يضرّونك. خذ راحتك.', '📷 زر الكاميرا (تحت الخريطة) يفتح وضع التصوير: اختر الوقت والفلتر والتقط صورة للوادي.'] }), 1200);
  return cfg;
}
