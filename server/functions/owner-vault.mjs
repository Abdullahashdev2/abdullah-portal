/* =====================================================================
   🔐 خزنة صاحب الحساب: POST /api/owner-vault  { idToken, op: 'get' | 'put' | 'del', k, box? }
   - لصاحب الحساب بس: تذكرة Google موثّقة، وإيميلها من قائمة OWNER_EMAIL (سر بلوحة Cloudflare)
   - السيرفر يحفظ «صندوق مقفول» بس: القفل والفتح يصيرون بجهاز صاحبه بكلمة سر ما تطلع منه
     (AES-GCM بمفتاح من PBKDF2). السيرفر نفسه ما يقدر يفتحه، ولا أحد يقرأه من Firestore
     (vault/… ما لها أي قاعدة تسمح للمتصفح → مقفولة على الكل غير السيرفر)
   - لو أي سر ناقص أو التذكرة غلط: نرفض (نقفل، ما نفتح)
   ===================================================================== */
import { verifyUser, serviceAccount, firestore, sha256 } from '../lib/gcp.mjs';

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const KEYS = new Set(['f1']), MAX_BODY = 1100000, MAX_C = 1000000, B64 = /^[A-Za-z0-9_-]+$/;
const tries = new Map();
const tooMany = (k, n) => { const now = Date.now(), t = (tries.get(k) || []).filter((x) => now - x < 600e3); t.push(now); tries.set(k, t); if (tries.size > 5000) tries.clear(); return t.length > n; };

/* الصندوق: { v:1, s: ملح (١٦ بايت), iv: (١٢ بايت), it: عدد اللفّات, c: النص المقفول } — كله base64url، وغير كذا نرفض */
export function checkBox(b) {
  if (!b || typeof b !== 'object' || Array.isArray(b) || b.v !== 1) return null;
  const { s, iv, it, c } = b;
  if (typeof s !== 'string' || s.length !== 22 || !B64.test(s)) return null;
  if (typeof iv !== 'string' || iv.length !== 16 || !B64.test(iv)) return null;
  if (!Number.isInteger(it) || it < 200000 || it > 5000000) return null;
  if (typeof c !== 'string' || c.length < 24 || c.length > MAX_C || !B64.test(c)) return null;
  return { v: 1, s, iv, it, c };
}

export default async (req, env, fetchFn = fetch, deps = {}) => {
  if (req.method !== 'POST') return json(405, { ok: false, code: 'post' });
  const E = (k) => String((env && env[k]) || (typeof process !== 'undefined' && process.env && process.env[k]) || '');
  const owners = E('OWNER_EMAIL').toLowerCase().split(/[,\s]+/).filter(Boolean);
  if (!owners.length) return json(503, { ok: false, code: 'no-owner' });
  const ip = (req.headers && req.headers.get && req.headers.get('cf-connecting-ip')) || 'x';
  if (tooMany('ip:' + ip, 40)) return json(429, { ok: false, code: 'slow' });
  const len = Number((req.headers && req.headers.get && req.headers.get('content-length')) || 0);
  if (len > MAX_BODY) return json(413, { ok: false, code: 'big' });
  let raw = ''; try { raw = await req.text(); } catch (e) { return json(400, { ok: false, code: 'bad' }); }
  if (raw.length > MAX_BODY) return json(413, { ok: false, code: 'big' });
  let body; try { body = JSON.parse(raw); } catch (e) { return json(400, { ok: false, code: 'bad' }); }
  if (!body || typeof body !== 'object') return json(400, { ok: false, code: 'bad' });
  const op = body.op, k = body.k;
  if (!['get', 'put', 'del'].includes(op) || typeof k !== 'string' || !KEYS.has(k)) return json(400, { ok: false, code: 'bad' });
  const user = await (deps.verify || verifyUser)(body.idToken, fetchFn).catch(() => null);
  if (!user || !user.verified || !owners.includes(String(user.email || '').toLowerCase())) return json(403, { ok: false, code: 'not-owner' });
  if (tooMany('u:' + user.uid, 30)) return json(429, { ok: false, code: 'slow' });
  let db = deps.db; if (!db) { const sa = serviceAccount(); if (!sa) return json(503, { ok: false, code: 'no-server' }); db = firestore(sa, fetchFn); }
  /* مسار الوثيقة من بصمة الحساب، مو الإيميل نفسه */
  const path = 'vault/' + sha256('v1:' + user.uid).slice(0, 32) + '_' + k;
  if (op === 'get') { const d = await db.get(path); const b = d && checkBox(d.data && d.data.box); return b ? json(200, { ok: true, box: b, at: (d.data && d.data.at) || 0 }) : json(404, { ok: false, code: 'none' }); }
  if (op === 'del') { await db.del(path); return json(200, { ok: true }); }
  const b = checkBox(body.box); if (!b) return json(400, { ok: false, code: 'bad-box' });
  await db.set(path, { box: b, at: Date.now() }); return json(200, { ok: true });
};
