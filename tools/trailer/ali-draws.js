// ✏️ «رسمات علي» — لقطات الفيديو التعريفي
const card = 'مقاتل اللهب';
const openCard = async (p, wait) => { await wait(2500); await p.locator('button', { hasText: card }).first().click(); await wait(500); };
// الوقت مزيّف من البداية (clockFirst)، فننتظر التحميل بخطوات صغيرة من وقتنا
// التحوّل يبدأ لما يطلع «✨ الرسمة تصحى…» (و#busy ما يروح إلا بعد ما يخلص التحوّل كله)
const untilReady = async (p, wait) => { for (let k = 0; k < 400 && !(await p.evaluate(() => (document.querySelector('#hint') || {}).textContent || '')).includes('تصحى'); k++) await wait(50); };
const full = async (p, wait) => { await openCard(p, wait); await p.evaluate(() => document.querySelector('#kFull').click()); await untilReady(p, wait); };

module.exports = {
  id: 'ali-draws', name: 'رسمات علي', tag: 'الرسمة تطلع من الورقة', ico: '✏️', acc: '#f472b6',
  bg: 'assets/covers/ali-draws.webp', url: 'apps/ali-draws/',
  hide: '#pBar, #stars, #stick, #acts, #banner, #hint, #busy, .sheet, #kindSheet{display:none!important}',
  shots: [
    { cap: 'رسمات علي… على الورق', dur: 2.6,
      init: async (p, wait) => { await wait(2500); await p.evaluate(() => { document.querySelector('#grid').scrollIntoView({ block: 'center' }); }); },
      frame: async (p) => { await p.evaluate(() => scrollBy(0, 1.2)); } },
    { cap: 'الرسمة تطلع من الورقة ✨', dur: 4.2, clockFirst: true, initScript: () => { try { localStorage.setItem('ali_world', '"paper"'); } catch (e) {} },
      init: full },
    { cap: 'تمشي وترقص بين العوالم', dur: 3.0, clockFirst: true, initScript: () => { try { localStorage.setItem('ali_world', '"forest"'); } catch (e) {} },
      init: async (p, wait) => { await full(p, wait); await wait(7000); await p.keyboard.down('w'); },
      frame: async (p, t, i) => { if (i === 30) { await p.keyboard.up('w'); await p.evaluate(() => document.querySelector('#aDance').click()); } } },
  ],
};
