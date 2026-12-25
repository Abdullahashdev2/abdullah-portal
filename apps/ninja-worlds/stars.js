// ⭐ نجوم الإتقان (المرحلة ٤٢): كل عالم ٣ نجوم — تخلّصه، تحل لغزه، وتنجح بتحدّيه. النجوم هي اللي تفتح الأبطال، مو العملات.
const PUZZLES = { w18: 'حل «لغز بلّورات الجمر» 🔥', w14: 'حل «لغز حجارة الصدى» 🪨', w1: 'حل «لغز الأختام» 🧩', w2: 'حل «لغز الأجراس» 🔔', w3: 'حل «لغز المرايا» 🪞', w5: 'حل «لغز التماثيل» 🗿', w4: 'حل «لغز الصناديق» 📦', w6: 'حل «لغز الحمم السريعة» ⏱️', w11: 'حل «لغز الأعلام» 🚩', w7: 'حل «لغز ساعة القبطان» 🕰️', w12: 'حل «لغز الميزان» ⚖️' }; // العوالم اللي فيها غرفة ألغاز (الباقي: اجمع كل الشظايا)
const CHALLENGE = {
  w5: ['noalarm', 'خلّصه بدون ولا إنذار 🚨'], w7: ['noalarm', 'خلّصها بدون ولا إنذار 🚨'],
  w12: ['ko', 'اهزم ٣٠٠ جندي ⚔️'], w9: ['nohit', 'خلّصه بدون ما تنضرب ❤️'],
  w17: ['win', 'اطلع الأول بسباق الطعوس 🥇'],
  w18: ['nofire', 'اكسب ثقة «الحارس الأخير» بدون ما تلمسك ناره 🔥'],
  w19: ['fast', 'رجّع الشظية للساعة بأقل من ٦ دقايق ⏱️'],
  w20: ['flips', 'خلّصه بـ٢٠ قلبة أو أقل 🙃'],
  w21: ['nofall', 'خلّصه بدون ما تطيح ولا مرة 🌙'],
  w22: ['threads', 'خلّصه بـ٢٢ خيط أو أقل 🔗'],
};
export const NO_STARS = ['hub', 'w13', 'dojo', 'vtrain', 'vexplore'];
export function starDefs(id) {
  return [['finish', 'خلّص العالم 🏁'], PUZZLES[id] ? ['puzzle', PUZZLES[id]] : ['shards', 'اجمع كل الشظايا 💎'], CHALLENGE[id] || ['nohit', 'خلّصه بدون ما تنضرب ❤️']];
}
export function starsOf(S, id) { return (S.stars && S.stars[id]) || [false, false, false]; }
/* 👑 وضع الأبطال: كل عالم تخلّصه فيه = تاج + نجمة إضافية (heroic.js) */
export const heroDone = (S, id) => !!(S.heroic && typeof S.heroic === 'object' && S.heroic[id] === true && !NO_STARS.includes(id));
export function heroStars(S) { let n = 0; if (S.heroic && typeof S.heroic === 'object') for (const k of Object.keys(S.heroic)) if (/^w\d{1,2}$/.test(k) && heroDone(S, k)) n++; return n; }
export function starTotal(S) { let n = 0; for (const k in S.stars || {}) n += S.stars[k].filter(Boolean).length; return n + heroStars(S); }
export function starIcons(S, id) { return starsOf(S, id).map((b) => (b ? '★' : '☆')).join('') + (heroDone(S, id) ? ' 👑' : ''); }
// 🔓 الأبطال يفتحون بالنجوم
export const HERO_NEED = { masoub: 0, layla: 0, classic: 0, samurai: 0, saif: 2, zil: 3, reem: 4, nova: 6, salma: 8 };
