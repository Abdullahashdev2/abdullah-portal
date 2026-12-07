// 🚗 «رحّال» — لقطات الفيديو التعريفي (كلها من وضع الروقان وعالم السماء)
const chill = (cfg) => ({
  initScript: (c) => { try { localStorage.setItem('sb3_chill', JSON.stringify(c)); } catch (e) {} },
  initArg: cfg,
  // الوقت مزيّف من البداية: ألوان السما تنحسب من وقت البداية، ولو تغيّر الوقت فجأة تطلع بيضا
  clockFirst: true,
  init: async (p, wait) => { await wait(2000); await p.click('[data-go=chill]'); await wait(700); await p.click('#chill [data-go=drive]'); await wait(4000); },
});
const BASE = { hideUi: true, diveFacts: false, diveHud: false, text: '', mapOn: false, vid: 'off', live: false };

module.exports = {
  id: 'saeq-albatal', name: 'رحّال', tag: 'الطريق لك… والسما بعد', ico: '🚗', acc: '#f59e0b',
  bg: 'assets/covers/saeq-albatal.webp', url: 'apps/saeq-albatal/',
  hide: '#drive > :not(canvas), #tapHint, .overlay, #howto, .ui, #slpHud{display:none!important}',
  shots: [
    { cap: 'قُد وقت الغروب', dur: 2.8, ...chill({ ...BASE, mode: 'drive', scene: 'sunset', cam: 'inside' }), warm: 1.2 },
    { cap: 'غُص بين الشعاب', dur: 2.8, ...chill({ ...BASE, mode: 'dive', diveTrip: 'reef' }) },
    { cap: 'جدّف بالروقان', dur: 2.6, ...chill({ ...BASE, mode: 'row' }), warm: 2 },
    { cap: 'وسيارتك… تطير ✈️', dur: 3.0, url: 'apps/saeq-albatal/flight.html?mode=chill&veh=flycar&auto=1',
      clockFirst: true, // عدّاد اللعبة لازم يبدأ على وقتنا من البداية (وإلا الشاشة سودا)
      init: async (p, wait) => { await wait(2500); await p.click('#bMorph').catch(() => {}); await wait(5000); } },
  ],
};
