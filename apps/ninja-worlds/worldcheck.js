/* 📄 فاحص «العالم كملف بيانات» (المرحلة ٥٥) — بدون أي استيراد عشان يشتغل بالمتصفح وبـ node
   الملف JSON بس (ما فيه كود)، وكل قطعة لازم تكون من القائمة المسموحة. أي غلط = رسالة واضحة بالعربي. */

/* القطع المسموحة: الاسم ← الحقول اللازمة (أرقام) */
export const PIECES = {
  plat: ['x', 'y', 'z'], wall: ['x', 'y', 'z'], slab: ['x0', 'x1', 'z0', 'z1', 'y'], stairs: ['x', 'z', 'y0', 'y1'], moving: ['x', 'y', 'z'],
  column: ['x', 'y', 'z'], arch: ['x', 'y', 'z'], tree: ['x', 'y', 'z'], palm: ['x', 'y', 'z'], crystal: ['x', 'y', 'z'], brazier: ['x', 'y', 'z'],
  banner: ['x', 'y', 'z'], monolith: ['x', 'y', 'z'], lamp: ['x', 'y', 'z'], crates: ['x', 'z'], container: ['x', 'z'], coral: ['x', 'y', 'z'], kelp: ['x', 'y', 'z'],
  railing: ['x0', 'x1', 'z0', 'z1'], walls: ['at', 'from', 'to'], locker: ['x', 'z'],
  spikes: ['x', 'y', 'z'], blade: ['x', 'y', 'z'], geyser: ['x', 'y', 'z'], bar: ['x', 'y', 'z'],
  mountains: [], clouds: [], stars: [], dunes: [], floaters: [], ocean: [], rain: [],
  gem: ['x', 'y', 'z'], key: ['x', 'y', 'z'], checkpoint: ['x', 'y', 'z'], note: ['x', 'y', 'z'], sign: ['x', 'z'], enemy: ['x', 'y', 'z'],
};
export const MATS = ['sand', 'dark', 'rock', 'cave', 'marble', 'gold', 'wood', 'metal', 'deck'];
export const THEMES = ['day', 'dusk', 'twilight', 'desert', 'sea', 'night', 'volcano', 'storm', 'neon', 'sunset', 'ice', 'snow', 'canyon', 'cave'];
export const ENEMIES = ['shadow', 'archer', 'brute', 'guard'];
export const MISSIONS = ['gems', 'reach', 'key', 'defeat'];
const LIMITS = { pieces: 600, enemies: 30, gems: 60, text: 400, lines: 8, missions: 8, coord: 2000 };

export function checkWorld(D) {
  const E = []; const err = (m) => { if (E.length < 30) E.push(m); };
  const num = (v) => typeof v === 'number' && isFinite(v) && Math.abs(v) <= LIMITS.coord;
  const str = (v, max = LIMITS.text) => typeof v === 'string' && v.length <= max;
  if (!D || typeof D !== 'object' || Array.isArray(D)) return ['الملف لازم يكون كائن JSON { … }'];
  if (D.v !== 1) err('«v» لازم تكون 1 (نسخة صيغة الملف)');
  if (!str(D.name, 60) || !D.name.trim()) err('«name» اسم العالم مطلوب (٦٠ حرف بالأكثر)');
  for (const k of ['sub', 'tease', 'for', 'music']) if (D[k] != null && !str(D[k], 120)) err(`«${k}» لازم نص قصير`);
  const th = typeof D.theme === 'string' ? D.theme : D.theme && D.theme.preset;
  if (!THEMES.includes(th)) err('«theme» لازم واحد من: ' + THEMES.join('، '));
  if (D.theme && typeof D.theme === 'object') for (const k of ['fog', 'sun']) if (D.theme[k] != null && !/^#[0-9a-f]{6}$/i.test(D.theme[k])) err(`theme.${k} لازم لون مثل "#ffcc88"`);
  if (!Array.isArray(D.spawn) || D.spawn.length < 3 || !D.spawn.slice(0, 4).every(num)) err('«spawn» لازم [x, y, z, اتجاه]');
  if (D.killY != null && !num(D.killY)) err('«killY» رقم');
  if (D.story != null) {
    if (typeof D.story !== 'object') err('«story» لازم كائن { intro, end }');
    else { if (D.story.intro != null && (!Array.isArray(D.story.intro) || D.story.intro.length > LIMITS.lines || !D.story.intro.every((s) => str(s)))) err('story.intro قائمة نصوص (٨ بالأكثر)'); if (D.story.end != null && !str(D.story.end)) err('story.end نص'); }
  }
  if (!Array.isArray(D.pieces) || !D.pieces.length) err('«pieces» قائمة القطع مطلوبة');
  else {
    if (D.pieces.length > LIMITS.pieces) err('القطع كثيرة: ' + D.pieces.length + ' (الحد ' + LIMITS.pieces + ')');
    let en = 0, gems = 0; const keys = new Set();
    D.pieces.forEach((p, i) => {
      const at = `القطعة رقم ${i + 1}`;
      if (!p || typeof p !== 'object') return err(at + ': لازم كائن');
      const need = PIECES[p.t]; if (!need) return err(`${at}: نوع غير معروف «${p.t}»`);
      for (const k of need) if (!num(p[k])) err(`${at} (${p.t}): «${k}» رقم مطلوب`);
      for (const [k, v] of Object.entries(p)) {
        if (k === 't') continue;
        if (typeof v === 'number') { if (!num(v)) err(`${at}: «${k}» رقم غير صالح`); }
        else if (typeof v === 'string') { if (!str(v)) err(`${at}: «${k}» نص طويل`); if (k === 'color' && !/^#[0-9a-f]{6}$/i.test(v)) err(`${at}: اللون لازم مثل "#ffcc88"`); if (k === 'm' && !MATS.includes(v)) err(`${at}: المادة «${v}» مو من: ${MATS.join('، ')}`); }
        else if (typeof v === 'boolean') {}
        else if (Array.isArray(v)) { if (k === 'path') { if (!v.length || v.length > 12 || !v.every((q) => Array.isArray(q) && q.length === 2 && q.every(num))) err(`${at}: «path» نقاط [[x,z], …] (١٢ بالأكثر)`); } else if (k === 'doors') { if (!v.every((d) => d && num(d.c) && (d.lock == null || str(d.lock, 40)))) err(`${at}: «doors» [{ c, lock? }]`); } else if (k === 'zone') { if (v.length !== 4 || !v.every(num)) err(`${at}: «zone» [x0, x1, z0, z1]`); } else err(`${at}: «${k}» قائمة غير متوقعة`); }
        else if (v && typeof v === 'object' && k === 'move') { if (!['x', 'y', 'z'].includes(v.axis) || !num(v.amp) || !num(v.speed)) err(`${at}: «move» { axis, amp, speed }`); }
        else err(`${at}: «${k}» قيمة غير مسموحة`);
      }
      if (p.t === 'enemy') { en++; if (p.kind != null && !ENEMIES.includes(p.kind)) err(`${at}: نوع العدو لازم واحد من: ${ENEMIES.join('، ')}`); }
      if (p.t === 'gem') gems++;
      if (p.t === 'key') { if (!str(p.name, 40) || !p.name) err(`${at}: المفتاح يحتاج «name»`); else keys.add(p.name); }
      if ((p.t === 'note' || p.t === 'sign') && !str(p.text) ) err(`${at}: «text» مطلوب`);
    });
    if (en > LIMITS.enemies) err('أعداء كثير: ' + en + ' (الحد ' + LIMITS.enemies + ')');
    if (gems > LIMITS.gems) err('جواهر كثير: ' + gems);
    D.pieces.filter((p) => p && p.t === 'walls').forEach((p) => (p.doors || []).forEach((d) => { if (d.lock && !keys.has(d.lock)) err(`باب مقفول بـ«${d.lock}» وما فيه مفتاح بهالاسم`); }));
    if (Array.isArray(D.missions)) D.missions.forEach((m, i) => {
      const at = `المهمة رقم ${i + 1}`;
      if (!m || !MISSIONS.includes(m.t)) return err(`${at}: نوعها لازم واحد من: ${MISSIONS.join('، ')}`);
      if (m.text != null && !str(m.text, 120)) err(`${at}: «text» قصير`);
      if (m.t === 'gems' && (!num(m.n) || m.n < 1 || m.n > gems)) err(`${at}: عدد الجواهر ${m.n} أكثر من الموجودة (${gems})`);
      if (m.t === 'reach' && !(Array.isArray(m.at) && m.at.length === 3 && m.at.every(num))) err(`${at}: «at» [x, y, z]`);
      if (m.t === 'key' && !keys.has(m.name)) err(`${at}: ما فيه مفتاح اسمه «${m.name}»`);
      if (m.t === 'defeat' && !D.pieces.some((p) => p && p.t === 'enemy' && p.mission)) err(`${at}: حط "mission": true على الأعداء اللي لازم تغلبهم`);
    });
  }
  if (D.missions != null && (!Array.isArray(D.missions) || D.missions.length > LIMITS.missions)) err('«missions» قائمة (٨ بالأكثر)');
  if (!D.exit || !num(D.exit.x) || !num(D.exit.y) || !num(D.exit.z)) err('«exit» مكان بوابة النهاية { x, y, z } مطلوب');
  return E;
}
