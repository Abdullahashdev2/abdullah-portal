/* 🗺️ قائمة العوالم ووش تحتاج تخلّص قبل كل واحد (نفس أقفال بوابات الساحة). تستخدمها صفحة العوالم بالنظارة وصفحة «تأمّل» */
const LIST = [['hub'], ['dojo'], ['w1'], ['w2', 'w1'], ['w3', 'w2'], ['w4', 'w3'], ['w5', 'w4'], ['w6', 'w5'], ['w7', 'w1'], ['w8', 'w1'], ['w9', 'w8'], ['w10', 'w8'], ['w11', 'w8'], ['w12'], ['vexplore'], ['vtrain'], ['w13'], ['w15'], ['w16'], ['w17'], ['w18'], ['w19'], ['w20'], ['w21'], ['w22', 'w22'], ['w14', 'w14']];
export function worldList(save, allowed) {
  const d = (save && save.done) || {}, b = (save && save.best) || {};
  /* العالم المخفي والأخير: ما نكشفهم بالقائمة إلا بعد ما توصلهم بنفسك */
  return LIST.filter(([id]) => (id !== 'w14' && id !== 'w22') || d[id] || b[id]).map(([id, need]) => ({ id, open: (!need || need === id || !!d[need] || !!d[id]) && allowed(id), need: need && !d[need] ? need : '' }));
}
