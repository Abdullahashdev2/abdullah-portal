// ✏️ «رسمات علي» — لقطات الفيديو التعريفي
const card = 'مقاتل اللهب';
const openCard = async (p) => { await p.waitForTimeout(2500); await p.locator('button', { hasText: card }).first().click(); await p.waitForTimeout(500); };
const ready = (p) => p.waitForFunction(() => !document.querySelector('#busy.on'), null, { timeout: 60000 });

module.exports = {
  id: 'ali-draws', name: 'رسمات علي', tag: 'الرسمة تطلع من الورقة', ico: '✏️', acc: '#f472b6',
  bg: 'assets/covers/ali-draws.webp', url: 'apps/ali-draws/',
  hide: '#pBar, #stars, #stick, #acts, #banner, #hint, #busy, .sheet, #kindSheet{display:none!important}',
  shots: [
    { cap: 'رسمات علي… على الورق', dur: 2.6,
      init: async (p) => { await p.waitForTimeout(2500); await p.evaluate(() => { document.querySelector('#grid').scrollIntoView({ block: 'center' }); }); },
      frame: async (p) => { await p.evaluate(() => scrollBy(0, 1.2)); } },
    { cap: 'الرسمة تطلع من الورقة ✨', dur: 4.2, initScript: () => { try { localStorage.setItem('ali_world', '"paper"'); } catch (e) {} },
      init: openCard,
      // نضغط «شخصية كاملة» والوقت واقف: التحميل يخلص بالوقت الحقيقي، والتحوّل نفسه يبدأ من أول فريم
      frame: async (p, t, i) => { if (i === 0) { await p.evaluate(() => document.querySelector('#kFull').click()); await ready(p); } } },
    { cap: 'تمشي وترقص بين العوالم', dur: 3.0, initScript: () => { try { localStorage.setItem('ali_world', '"forest"'); } catch (e) {} },
      init: async (p) => { await openCard(p); await p.click('#kFull'); await ready(p); await p.waitForTimeout(7000); await p.keyboard.down('w'); },
      frame: async (p, t, i) => { if (i === 30) { await p.keyboard.up('w'); await p.evaluate(() => document.querySelector('#aDance').click()); } } },
  ],
};
