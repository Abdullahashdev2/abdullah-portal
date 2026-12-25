// «الشاشة الكبيرة»: the game runs on the TV/PC, a phone becomes a wireless controller (WebRTC via PeerJS)
const loadScript = (src) => new Promise((res, rej) => { if (document.querySelector(`script[data-src="${src}"]`)) return res(); const s = document.createElement('script'); s.src = src; s.dataset.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const PAD_KEYS = ['jump', 'atk', 'roll', 'act', 'sp', 'pause', 'aim', 'throw', 'prone', 'fly', 'rope', 'run', 'rew', 'zin', 'zout', '__ok'];
export const remote = { on: false, mx: 0, my: 0, jumpH: false, rollH: false, rewH: false };
let peer = null, conn = null, last = {}, hooks = null, code = '', tvSeen = 0, tvTries = 0;
const $ = (s) => document.querySelector(s);
const status = (t) => { $('#tvStatus').textContent = t; };

export async function openTV(h) {
  hooks = h; $('#tv').classList.add('on');
  if (peer && !peer.destroyed && code) return;
  status('⏳ جاري التجهيز…');
  try { await loadScript('lib/peerjs.min.js'); await loadScript('lib/qrcode.js'); }
  catch (e) { status('تعذّر تحميل أداة الاتصال — تأكد من الإنترنت'); return; }
  create();
}
export function closeTV() { $('#tv').classList.remove('on'); }
function create() {
  code = String(1000 + Math.floor(Math.random() * 9000));
  peer = new window.Peer('abdnw-' + code, { debug: 0 });
  peer.on('open', () => render());
  peer.on('error', (e) => {
    if (e.type === 'unavailable-id') { peer.destroy(); if ((tvTries = (tvTries || 0) + 1) < 8) create(); else status('⚠️ ما قدرنا نجهّز كود — سكّر وجرّب بعد شوي'); return; }
    if (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error') status('⚠️ انقطع الاتصال بخادم الربط — سكّر النافذة وجرّب مرة ثانية');
  });
  peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
  peer.on('connection', (c) => {
    /* 🛡️ ١٨: جوال ثاني ما يطرد اللي متصل (إلا لو الأول ساكت أكثر من ٨ ثواني) */
    if (conn && conn.open && performance.now() - (tvSeen || 0) < 8000) { c.on('open', () => { try { c.send({ deny: 'busy' }); } catch (e) {} setTimeout(() => { try { c.close(); } catch (e) {} }, 300); }); return; }
    if (conn) try { conn.close(); } catch (e) {}
    conn = c; tvSeen = performance.now(); last = {};
    c.on('open', () => { remote.on = true; lastLayout = ''; status('✅ الجوال متصل! استمتع 🎮'); hooks.onConnect(); setTimeout(closeTV, 1400); });
    c.on('data', (d) => { if (conn !== c) return; tvSeen = performance.now(); onData(d); });
    c.on('close', () => { if (conn !== c) return; remote.on = false; remote.mx = remote.my = 0; remote.jumpH = remote.rollH = remote.rewH = false; conn = null; hooks.onDisconnect(); });
  });
}
function render() {
  /* 70.1: يد تحكم وحدة للبوابة كلها (نفس أزرار اللعب بالضبط) — p=nw يعني اتصل بالعالم مباشرة */
  const url = new URL('../../pad.html?p=nw&c=' + code, location.href).href;
  $('#tvCode').textContent = code; $('#tvUrl').textContent = url.replace(/^https?:\/\//, '');
  try { const qr = window.qrcode(0, 'M'); qr.addData(url); qr.make(); $('#tvQr').innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); } catch (e) {}
  status('📱 امسح الرمز بكاميرا الجوال، أو افتح الرابط واكتب الكود');
}
function onData(d) {
  if (!d || typeof d !== 'object') return;
  const h = d.h && typeof d.h === 'object' ? d.h : {};
  remote.mx = clamp(+d.x || 0, -1, 1); remote.my = clamp(+d.y || 0, -1, 1); remote.jumpH = !!(d.j || h.jump); remote.rollH = !!(d.r || h.roll); remote.rewH = !!h.rew; /* ⏪ مطوّل */
  /* 70.1: كل أزرار اللعب (مو بس ٥) — الرمي والانبطاح والطيران والخطّاف والسرعة والتكبير */
  if (d.c && typeof d.c === 'object') for (const k of PAD_KEYS) {
    const v = d.c[k] | 0, p = last[k];
    if (p != null && v > p && v - p < 20) hooks.press(k, v - p);
    last[k] = v;
  }
  if (d.dx || d.dy) hooks.look(clamp(+d.dx || 0, -400, 400), clamp(+d.dy || 0, -400, 400));
}
const portalCast = () => { try { return window.parent !== window && window.parent.PortalCast ? window.parent.PortalCast : null; } catch (e) { return null; } };
/* يرسل للجوال (اتصال مباشر بس — البوابة ترسل الترتيب بنفسها) ترتيب الأزرار لما يتغيّر */
let lastLayout = '';
export function sendLayout(L) { if (!conn || !conn.open || !L) return; const s = JSON.stringify(L); if (s === lastLayout) return; lastLayout = s; try { conn.send({ layout: L }); } catch (e) {} }
export function sendTV(o) { if (conn && conn.open) { try { conn.send(o); } catch (e) {} return; } const pc = portalCast(); if (pc && remote.on) pc.send(o); }
// inside the family portal: the portal owns the phone connection and forwards raw controller packets here
export function attachPortal(h, layout, force) {
  if (!portalCast() && !force) return;
  Object.defineProperty(window, '__castLayout', { configurable: true, get: layout });
  window.__castInput = (d) => { if (!remote.on) { remote.on = true; last = {}; hooks = h; h.onConnect(); } hooks = h; onData({ ...d, j: !!(d.h && d.h.jump), r: !!(d.h && d.h.roll) }); };
  window.__castLeave = () => { remote.on = false; remote.mx = remote.my = 0; remote.jumpH = remote.rollH = remote.rewH = false; h.onDisconnect(); };
}
