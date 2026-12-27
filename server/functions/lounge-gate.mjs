/* =====================================================================
   🚪 /api/lounge-gate — باب ملفات المساحة
   - GET                         → { ok, role }   (هل كوكي الملفات سليم؟)
   - POST { pass }               → كوكي الملفات للشريك (تصريح الدعوة لازم يكون من توقيع السيرفر وما انتهى)
   - POST { idToken, days }      → صاحب المساحة بس (OWNER_EMAIL): تصريح دعوة جديد لشريكه، يعيش ١ أو ٧ أو ٣٠ يوم
   الملفات نفسها يقفلها worker.js (GATED): بدون كوكي سليم = ٤٠٤
   ===================================================================== */
import { verifyUser } from '../lib/gcp.mjs';
import { mint, check, readCookie, cookieFor, hasKey, DAY } from '../lib/gate.mjs';

const json = (status, body, extra = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });
const tries = new Map();
const tooMany = (k, n) => { const now = Date.now(), t = (tries.get(k) || []).filter((x) => now - x < 600e3); t.push(now); tries.set(k, t); if (tries.size > 5000) tries.clear(); return t.length > n; };
export const PASS_DAYS = [1, 7, 30];

export default async (req, env, fetchFn = fetch) => {
  if (req.method === 'GET') {
    const c = await check(env, readCookie(req), 'c');
    return json(200, c && c !== 'old' ? { ok: true, role: c.role } : { ok: false });
  }
  if (req.method !== 'POST') return json(405, { ok: false, code: 'method' });
  if (!(await hasKey(env))) return json(503, { ok: false, code: 'no-key' });
  const ip = (req.headers && req.headers.get && req.headers.get('cf-connecting-ip')) || 'x';
  if (tooMany(ip, 30)) return json(429, { ok: false, code: 'slow' });
  let body; try { body = await req.json(); } catch (e) { return json(400, { ok: false, code: 'bad' }); }
  if (!body || typeof body !== 'object') return json(400, { ok: false, code: 'bad' });

  /* صاحب المساحة يطلب تصريح دعوة */
  if (typeof body.idToken === 'string') {
    const E = (k) => String((env && env[k]) || (typeof process !== 'undefined' && process.env && process.env[k]) || '');
    const owners = E('OWNER_EMAIL').toLowerCase().split(/[,\s]+/).filter(Boolean);
    if (!owners.length) return json(503, { ok: false, code: 'no-owner' });
    const days = Number(body.days); if (!PASS_DAYS.includes(days)) return json(400, { ok: false, code: 'bad' });
    const user = await verifyUser(body.idToken, fetchFn).catch(() => null);
    if (!user || !user.verified || !owners.includes(String(user.email || '').toLowerCase())) return json(403, { ok: false, code: 'not-owner' });
    const pass = await mint(env, 'p', 'g', { mins: days * DAY });
    return pass ? json(200, { ok: true, pass }) : json(503, { ok: false, code: 'no-key' });
  }

  /* الشريك: تصريح الدعوة → كوكي الملفات */
  if (typeof body.pass === 'string') {
    if (body.pass.length > 64) return json(400, { ok: false, code: 'bad' });
    const p = await check(env, body.pass, 'p');
    if (p === 'old') return json(403, { ok: false, code: 'old' });
    if (!p) return json(403, { ok: false, code: 'bad' });
    const sc = await cookieFor(env, p.role, p.exp);
    return sc ? json(200, { ok: true, role: p.role }, { 'set-cookie': sc }) : json(503, { ok: false, code: 'no-key' });
  }
  return json(400, { ok: false, code: 'bad' });
};
