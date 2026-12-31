/* 🎮 يد وهمية للفحص: تتصرف مثل كروم الأندرويد بالضبط مع يد ما يعرفها:
   mapping فاضي، وما تطلع بالقائمة إلا بعد أول ضغطة، وقبلها جهاز شبح (حساس بصمة) بالخانة الأولى.
   الاستخدام: await context.addInitScript(fakePad, { mode: 'android' }); بعدها tap(p, 'A') أو stick(p, 'L', x, y) */
const NAMES = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, VIEW: 8, MENU: 9, L3: 10, R3: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15, HOME: 16 };
function fakePad(o) {
  const mk = (id, idx, nb, na, map) => ({ id, index: idx, connected: true, mapping: map, timestamp: 0, axes: Array(na).fill(0), buttons: Array.from({ length: nb }, () => ({ pressed: false, touched: false, value: 0 })), vibrationActuator: null });
  const std = o && o.mode === 'std', ghost = mk('Goodix Fingerprint Sensor', 0, 17, 4, ''), pad = mk('Pad (Vendor: 3537 Product: 1022)', std ? 0 : 1, 17, 4, std ? 'standard' : '');
  const F = window.__pad = { pad, on: false, rum: [], reads: 0 };
  pad.vibrationActuator = { playEffect: (t, e) => { F.rum.push(e); return Promise.resolve('complete'); } };
  const wake = () => { if (F.on) return; F.on = true; const e = new Event('gamepadconnected'); e.gamepad = pad; dispatchEvent(e); };
  F.btn = (i, v) => { wake(); pad.buttons[i] = { pressed: v > 0.12, touched: v > 0, value: v }; pad.timestamp = performance.now(); };
  F.ax = (i, v) => { wake(); pad.axes[i] = v; pad.timestamp = performance.now(); };
  F.off = () => { F.on = false; const e = new Event('gamepaddisconnected'); e.gamepad = pad; dispatchEvent(e); };
  const get = () => { F.reads++; return std ? [F.on ? pad : null, null, null, null] : [ghost, F.on ? pad : null, null, null]; };
  Object.defineProperty(navigator, 'getGamepads', { configurable: true, writable: true, value: get });
  /* الإطارات اللي بنفس الموقع (اللعبة داخل البوابة) لها نفس اليد: كل إطار يركّبها لنفسه، والفحص يضغط بالاثنين */
}
/* الضغط: ينتظر فريمات حقيقية بدل وقت ثابت (الرسم بالمحاكي بطيء) */
const frames = (p, n) => p.evaluate((n) => new Promise((r) => { const f = () => (n-- <= 0 ? r() : requestAnimationFrame(f)); f(); }), n);
const idx = (b) => { const i = typeof b === 'number' ? b : NAMES[b]; if (i === undefined) throw new Error('زر غير معروف: ' + b); return i; };
async function tap(p, b, ms = 0, n = 3) { const i = idx(b); await p.evaluate((i) => window.__pad.btn(i, 1), i); await frames(p, n); if (ms) await p.waitForTimeout(ms); await p.evaluate((i) => window.__pad.btn(i, 0), i); await frames(p, 3); }
async function hold(p, b, v = 1) { await p.evaluate(([i, v]) => window.__pad.btn(i, v), [idx(b), v]); }
async function stick(p, s, x, y) { await p.evaluate(([k, x, y]) => { window.__pad.ax(k, x); window.__pad.ax(k + 1, y); }, [s === 'R' ? 2 : 0, x, y]); }
const foc = (p, cls) => p.evaluate((c) => { const e = document.querySelector('.' + c); return e ? (e.id || e.textContent.trim().slice(0, 30)) : ''; }, cls || 'pad-f');
module.exports = { fakePad, tap, hold, stick, frames, foc, NAMES };
