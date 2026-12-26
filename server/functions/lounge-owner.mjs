/* =====================================================================
   🔒 صاحب المساحة: POST /api/lounge-owner  { idToken }  →  { ok: true }
   - يتأكد من تذكرة الدخول (Firebase) عند Google، وإن الإيميل موثّق ومن قائمة OWNER_EMAIL
   - OWNER_EMAIL «سر» بلوحة Cloudflare (ما ينكتب بالكود — المستودع عام)
   - لو السر ناقص أو التذكرة غلط: نرفض (نقفل، ما نفتح)
   ===================================================================== */
import { verifyUser } from '../lib/gcp.mjs';

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const tries = new Map();
const tooMany = (k) => { const now = Date.now(), t = (tries.get(k) || []).filter((x) => now - x < 600e3); t.push(now); tries.set(k, t); if (tries.size > 5000) tries.clear(); return t.length > 20; };

export default async (req, env, fetchFn = fetch) => {
  if (req.method !== 'POST') return json(405, { ok: false, error: 'POST only' });
  const E = (k) => String((env && env[k]) || (typeof process !== 'undefined' && process.env && process.env[k]) || '');
  const owners = E('OWNER_EMAIL').toLowerCase().split(/[,\s]+/).filter(Boolean);
  if (!owners.length) return json(503, { ok: false, code: 'no-owner' });
  const ip = (req.headers && req.headers.get && req.headers.get('cf-connecting-ip')) || 'x';
  if (tooMany(ip)) return json(429, { ok: false, code: 'slow' });
  let body; try { body = await req.json(); } catch (e) { return json(400, { ok: false, code: 'bad' }); }
  const user = await verifyUser(body && body.idToken, fetchFn).catch(() => null);
  if (!user || !user.verified || !owners.includes(String(user.email || '').toLowerCase())) return json(403, { ok: false, code: 'not-owner' });
  return json(200, { ok: true });
};
