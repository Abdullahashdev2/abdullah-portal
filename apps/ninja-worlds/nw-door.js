/* 🚪 باب صغير قدّام ملفات خاصة: السيرفر ما يعطيها إلا لصاحبها (حسابه في Google) أو لشريكه المدعو (تصريح من السيرفر داخل رابط الدعوة).
   هنا بس نطلب «كوكي الملفات» من السيرفر، وبعدها ننزّل الملفات. لو ما فيه صلاحية: ما ينزل شي، ونطلع رسالة قصيرة.
   على جهاز التجربة (localhost) ما فيه سيرفر، فننزّلها مباشرة. */
import { ownerToken } from './cloud-screen.js';

/* gatetest: لتجربة الباب نفسه على جهاز التجربة مع سيرفر Cloudflare المحلي (wrangler dev) */
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !/[?&]gatetest(=|&|$)/.test(location.search);
const PK = 'nw_lg_p';
/* كلمة السر بالبوابة: نقارن بصمة، مو نص */
const norm = (s) => String(s || '').normalize('NFKC').trim().toLowerCase().replace(/[\u064B-\u0652\u0640\s]/g, '').replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 0x6f0);
const fnv = (s) => { let x = 0x811c9dc5; for (const c of norm(s)) { x ^= c.codePointAt(0); x = Math.imul(x, 0x01000193) >>> 0; } return x.toString(36); };
const KEYH = ['1jrvxu6', '1qfti3b'];
const PASS_RE = /^p1\.g\.[0-9a-z]{1,9}\.[A-Za-z0-9_-]{22}$/;
export const passFrom = (s) => { const m = /(?:^#|[#&])gp=(p1\.g\.[0-9a-z]{1,9}\.[A-Za-z0-9_-]{22})(?=&|$)/.exec(String(s || '')); return m ? m[1] : ''; };
const ls = { get: (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }, del: (k) => { try { localStorage.removeItem(k); } catch (e) {} } };
const post = (u, b) => fetch(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b), cache: 'no-store', credentials: 'same-origin' });

async function status() { try { const r = await fetch('/api/lounge-gate', { cache: 'no-store', credentials: 'same-origin' }); return r.ok && (await r.json()).ok === true; } catch (e) { return false; } }
/* 'ok' | 'old' | 'bad' | 'slow' | 'setup' | 'net' */
async function byPass(p) {
  if (!PASS_RE.test(p)) return 'bad';
  try {
    const r = await post('/api/lounge-gate', { pass: p }); if (r.ok) return 'ok';
    let c = ''; try { c = (await r.json()).code; } catch (e) { c = ''; }
    return r.status === 429 ? 'slow' : r.status === 503 ? 'setup' : c === 'old' ? 'old' : r.status === 403 ? 'bad' : 'net';
  } catch (e) { return 'net'; }
}
/* صاحب المساحة: تذكرة دخوله من Google بكوكي، والسيرفر يتأكد منها بمفاتيح Google العامة (ما تحتاج أي سر).
   التذكرة تعيش ساعة: الكوكي ينتهي معها، ونحط الجديدة قبل ما تخلص */
let OWN = false, OWN_EXP = 0;
const tokExp = (t) => { try { const p = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); return +p.exp || 0; } catch (e) { return 0; } };
function ownCookie(t) { const e = tokExp(t), s = Math.floor(e - Date.now() / 1000 - 30); if (s < 30) return false; document.cookie = 'nw_lgo=' + encodeURIComponent(t) + '; Path=/; Max-Age=' + s + '; Secure; SameSite=Strict'; OWN_EXP = e; return true; }
/* 'ok' | 'login' | 'no' | 'slow' | 'setup' | 'net' */
async function byOwner() {
  let t = null; try { t = await ownerToken(); } catch (e) { t = null; }
  if (!t) return 'login';
  try {
    const r = await post('/api/lounge-owner', { idToken: t });
    if (r.ok) { OWN = true; ownCookie(t); return 'ok'; }
    return r.status === 403 ? 'no' : r.status === 429 ? 'slow' : r.status === 503 ? 'setup' : 'net';
  } catch (e) { return 'net'; }
}
let lastPass = 0;
async function renew() {
  if (OWN && OWN_EXP - Date.now() / 1000 < 600) { let t = null; try { t = await ownerToken(); } catch (e) { t = null; } if (t) ownCookie(t); }
  const p = ls.get(PK); if (p && Date.now() - lastPass > 20 * 60e3) { lastPass = Date.now(); await byPass(p); }
}

const MSG = {
  login: ['مكان خاص', 'ينفتح لصاحبه بس. ادخل بحسابك بالبوابة، وبعدين ارجع هنا.'],
  no: ['هذا الحساب ما عنده صلاحية', 'لو وصلتك دعوة، افتح الرابط اللي وصلك كامل.'],
  old: ['الدعوة انتهت', 'اطلب رابط جديد من اللي دعاك.'],
  bad: ['الرابط ناقص أو غلط', 'افتح الرابط كامل مثل ما وصلك.'],
  slow: ['محاولات كثيرة', 'انتظر شوي وجرّب مرة ثانية.'],
  setup: ['باقي خطوة بالسيرفر', 'صاحب المكان لازم يكمّل الإعداد.'],
  net: ['ما قدرنا نتأكد', 'تأكد من النت وجرّب مرة ثانية.'],
  nogp: ['الرابط ناقصه تصريح', 'اطلب رابط جديد من اللي دعاك.'],
};
function show(r) {
  const old = document.getElementById('nwDoor'); if (old) old.remove();
  const m = MSG[r] || MSG.net, d = document.createElement('div'); d.id = 'nwDoor'; d.dir = 'rtl';
  d.style.cssText = 'position:fixed;inset:0;z-index:99999;display:grid;place-items:center;background:rgba(5,6,14,.86);font-family:inherit;padding:16px';
  d.innerHTML = '<div style="max-width:340px;width:100%;background:#141625;border:1px solid #2a2d45;border-radius:18px;padding:22px 20px;color:#eef;text-align:center;box-sizing:border-box">'
    + '<div style="font-size:34px;line-height:1">🔒</div><h2 style="margin:10px 0 6px;font-size:19px"></h2><p style="margin:0 0 16px;font-size:15px;line-height:1.6;opacity:.85"></p>'
    + '<div data-r style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"></div></div>';
  d.querySelector('h2').textContent = m[0]; d.querySelector('p').textContent = m[1];
  let un = null; const bye = () => { d.remove(); if (un) un(); un = null; }, row = d.querySelector('[data-r]'), btn = (t, pri, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.style.cssText = 'min-height:44px;padding:0 18px;border-radius:999px;border:0;font:inherit;font-size:15px;cursor:pointer;' + (pri ? 'background:#facc15;color:#1a1400;font-weight:700' : 'background:#262a40;color:#eef'); b.onclick = fn; row.appendChild(b); return b; };
  if (r === 'login') btn('ادخل بحسابي', true, () => { location.href = '/#login'; });
  if (r === 'net' || r === 'slow' || r === 'setup') btn('جرّب مرة ثانية', true, () => { bye(); enter(); });
  btn('رجوع', false, () => { bye(); window.__cover = false; }); document.body.appendChild(d); row.firstChild.focus();
  /* 🎮 اليد تتنقل بين أزرار الرسالة، وB = رجوع */
  if (window.Pad) un = window.Pad.layer({ scope: () => d, back: () => { row.lastChild.click(); return true; } });
}

let P = null, T = 0;
export function enter() {
  if (P) return P;
  P = (async () => {
    if (!LOCAL && !(await status())) {
      let r = '';
      const p = passFrom(location.hash) || ls.get(PK);
      if (p) { r = await byPass(p); if (r === 'ok') { ls.set(PK, p); lastPass = Date.now(); } else if (r === 'old' || r === 'bad') ls.del(PK); }
      if (r !== 'ok') { const o = await byOwner(); if (o === 'ok' || !r || r === 'bad' || r === 'net') r = o; }
      /* رابط دعوة بدون تصريح السيرفر: الرابط قديم أو السيرفر ناقصه إعداد */
      if (r === 'login' && /[#&]inv=/.test(location.hash)) r = 'nogp';
      if (r !== 'ok') { show(r); P = null; return null; }
    }
    const m = await import('./lounge.js');
    /* الكوكي له عمر: نجدده بهدوء وأنت داخل (الملفات الثقيلة تنزل وقت ما تحتاجها) */
    if (!LOCAL && !T) T = setInterval(() => { renew().catch(() => {}); }, 4 * 60e3);
    const r = m.openLounge(); window.__cover = false; return r;
  })().catch(() => { P = null; show('net'); return null; });
  return P;
}
export function tryKey(v) { if (!KEYH.includes(fnv(v))) return false; enter(); return true; }
