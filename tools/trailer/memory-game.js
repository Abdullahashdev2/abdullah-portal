// 🧠 «لعبة الذاكرة» — لقطات الفيديو التعريفي (نضغط البطاقات بنفسنا)
const pick = (e, n) => (p) => p.evaluate(([e, n]) => { const c = [...document.querySelectorAll('.c')].filter((x) => x.dataset.e === e && !x.classList.contains('flip'))[n || 0]; if (c) c.click(); }, [e, n]);
const E = ['🐱', '🐶', '🦊', '🐼', '🐸', '🦁', '🐵', '🐰'];
// جدول: [ثانية، إيموجي] — كل ضغطة بوقتها
const play = (steps) => async (p, t, i) => { for (const [s, e] of steps) if (Math.round(s * 24) === i) await pick(e)(p); };

module.exports = {
  id: 'memory-game', name: 'لعبة الذاكرة', tag: 'اقلب… وتذكّر', ico: '🧠', acc: '#fb923c',
  bg: 'assets/covers/memory-game.webp', url: 'apps/memory-game/',
  // ترتيب أفقي للفيديو بس: البطاقات يمين كبيرة، والعنوان والجملة يسار
  hide: `body{display:grid!important;grid-template-columns:470px 380px;grid-auto-rows:min-content;justify-content:center;align-content:center;column-gap:50px;height:100vh;padding:0!important}
    .board{grid-column:1;grid-row:1/span 6;width:470px!important} h1,.stats,.win,.best,button.again{grid-column:2;justify-self:center} h1{font-size:2.6em!important;margin-top:40px!important}
    button.again{display:none} #__trcap{right:50%!important;bottom:22%!important}`,
  shots: [
    { cap: 'اقلب بطاقتين…', dur: 2.6, frame: play([[0.3, E[0]], [0.8, E[1]]]) },
    { cap: 'لقيت الزوج؟ 🎉', dur: 3.0, frame: play([[0.2, E[2]], [0.5, E[2]], [1.0, E[3]], [1.3, E[3]], [1.8, E[4]], [2.1, E[4]]]) },
    { cap: 'خلّصها بأقل محاولات 🏆', dur: 3.2,
      init: async (p) => { for (const e of E.slice(0, 6)) { await pick(e)(p); await pick(e)(p); } },
      frame: play([[0.2, E[6]], [0.5, E[6]], [0.9, E[7]], [1.2, E[7]]]) },
  ],
};
