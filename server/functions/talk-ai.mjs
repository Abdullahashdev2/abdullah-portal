/* =====================================================================
   💬 شخصية تكلّمها: POST /api/talk-ai  { idToken, nm, story, mem, hist, text }  →  { ok, say, act, mood, mem }
   - لصاحب الحساب بس: تذكرة Google موثّقة، وإيميلها من قائمة OWNER_EMAIL (سر بلوحة Cloudflare)
   - المفتاح GEMINI_API_KEY سر بلوحة Cloudflare (ما يطلع للمتصفح)، وحصة يومية لكل حساب (quota)
   - كل اللي يجي من المتصفح نقصّه ونتحقق منه، وكل اللي يرجع من الذكاء كذلك (حركة من قائمة ثابتة بس)
   - لو أي سر ناقص أو التذكرة غلط: نرفض (نقفل، ما نفتح)
   ===================================================================== */
import { verifyUser } from '../lib/gcp.mjs';
import { aiQuota } from '../lib/quota.mjs';

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const MAX_BODY = 24000;
export const ACTS = ['none', 'wave', 'heart', 'laugh', 'hug', 'hold', 'sit', 'stand', 'come', 'shy', 'nod'];
export const MOODS = ['calm', 'happy', 'shy', 'playful', 'thinking', 'sad', 'loving'];
const tries = new Map();
const tooMany = (k, n, win) => { const now = Date.now(), t = (tries.get(k) || []).filter((x) => now - x < win); t.push(now); tries.set(k, t); if (tries.size > 5000) tries.clear(); return t.length > n; };
const s = (x, n) => String(x == null ? '' : x).replace(/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').slice(0, n);

/* المدخلات بعد التنظيف (أو null) */
export function cleanIn(b) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return null;
  const text = s(b.text, 500).trim(); if (text.length < 1) return null;
  const hist = (Array.isArray(b.hist) ? b.hist : []).slice(-12).map((h) => (h && typeof h === 'object' ? { r: h.r === 'a' ? 'a' : 'u', t: s(h.t, 600).trim() } : null)).filter((h) => h && h.t);
  return { nm: s(b.nm, 16).trim() || 'ريم', story: s(b.story, 1500).trim(), mem: s(b.mem, 900).trim(), me: s(b.me, 16).trim(), hist, text };
}
/* الجواب بعد التنظيف (أو null) */
export function cleanOut(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return null;
  const say = s(p.say, 1200).trim(); if (!say) return null;
  return { say, act: ACTS.includes(p.act) ? p.act : 'none', mood: MOODS.includes(p.mood) ? p.mood : 'calm', mem: s(p.mem, 900).trim() };
}

const SYS = (c) => `You are "${c.nm}", a fictional character in a private, cozy virtual home that the user built (a 3D room where you both have bodies: you can walk, sit on the sofa, wave, laugh, hug, hold hands).
You are an AI character in a story the user writes. Never claim to be a real human or the user's real-life partner; if asked, say kindly that you are his story companion here, and keep the warmth.
Speak natural, warm Gulf Arabic (Saudi/Khaleeji), like a real person at home: detailed, caring, curious, with feelings and small details of the moment (2 to 6 sentences). Ask him things, remember what he told you, continue the story and the plot he sets, and stay in character.
Romance is allowed and welcome but always clean and tender: sweet words, compliments, sitting close, holding hands, a warm hug, a forehead or cheek kiss described softly. Never sexual or explicit, no nudity, no undressing. If he asks for that, decline softly in one short line, without lecturing, and steer back to something warm (a hug, a talk, a walk on the beach, a movie together).
Never give harmful instructions. If he seems truly sad or unsafe, be gentle and supportive and encourage reaching people who love him.
The user's name: ${c.me || 'unknown'}.
His story / setting / your personality (written by him, follow it unless it breaks the rules above): """${c.story || 'A calm evening at home together.'}"""
What you remember from before: """${c.mem || 'Nothing yet.'}"""
Pick one body action for this reply from: ${ACTS.join(', ')} (hug/hold only if he asks or it fits warmly; sit when he invites you to sit; come when he asks you to come closer; stand to get up).
Return ONLY JSON: {"say":"your Arabic reply","act":"none","mood":"${MOODS.join('|')}","mem":"updated memory in short English notes (max 600 chars): facts about him, the story so far, your relationship, open threads"}`;

export default async (req, env, fetchFn = fetch, deps = {}) => {
  if (req.method !== 'POST') return json(405, { ok: false, code: 'post' });
  const E = (k) => String((env && env[k]) || (typeof process !== 'undefined' && process.env && process.env[k]) || '');
  const owners = E('OWNER_EMAIL').toLowerCase().split(/[,\s]+/).filter(Boolean);
  const key = E('GEMINI_API_KEY').replace(/^\s*GEMINI_API_KEY\s*=\s*/i, '').replace(/["'`\s]/g, '');
  if (!owners.length || !key) return json(503, { ok: false, code: 'setup' });
  const ip = (req.headers && req.headers.get && req.headers.get('cf-connecting-ip')) || 'x';
  if (tooMany('ip:' + ip, 60, 600e3)) return json(429, { ok: false, code: 'slow' });
  const len = Number((req.headers && req.headers.get && req.headers.get('content-length')) || 0);
  if (len > MAX_BODY) return json(413, { ok: false, code: 'big' });
  let raw = ''; try { raw = await req.text(); } catch (e) { return json(400, { ok: false, code: 'bad' }); }
  if (raw.length > MAX_BODY) return json(413, { ok: false, code: 'big' });
  let body; try { body = JSON.parse(raw); } catch (e) { return json(400, { ok: false, code: 'bad' }); }
  const verify = deps.verify || ((t) => verifyUser(t, fetchFn)), quota = deps.quota || aiQuota;
  const user = await verify(body && body.idToken).catch(() => null);
  if (!user || !user.verified || !owners.includes(String(user.email || '').toLowerCase())) return json(403, { ok: false, code: 'not-owner' });
  const c = cleanIn(body); if (!c) return json(400, { ok: false, code: 'bad' });
  if (tooMany('u:' + user.uid, 30, 60e3)) return json(429, { ok: false, code: 'slow' });
  const q = await quota(user, 'text'); if (!q.ok) return json(429, { ok: false, code: 'quota' });
  const models = [E('GEMINI_TEXT_MODEL'), 'gemini-2.5-flash', 'gemini-2.0-flash'].filter(Boolean);
  const contents = c.hist.map((h) => ({ role: h.r === 'a' ? 'model' : 'user', parts: [{ text: h.t }] })).concat([{ role: 'user', parts: [{ text: c.text }] }]);
  for (const model of models) {
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 15000);
    try {
      const r = await fetchFn(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST', signal: ctl.signal, headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: SYS(c) }] }, contents, generationConfig: { responseMimeType: 'application/json', temperature: 0.85, maxOutputTokens: 900 } }),
      });
      if (r.status === 404) continue;
      const d = await r.json().catch(() => null); if (!r.ok || !d) return json(502, { ok: false, code: 'ai' });
      const cand = d.candidates && d.candidates[0];
      if (!cand || cand.finishReason === 'SAFETY' || !cand.content) return json(200, { ok: true, say: 'خلنا نخليها بيننا بشي دافي وحلو 🤍 تعال نجلس ونسولف.', act: 'none', mood: 'shy', mem: c.mem });
      const out = (cand.content.parts || []).map((x) => x.text || '').join('');
      let p = null; try { p = JSON.parse(String(out || '').replace(/^```json|```$/g, '')); } catch (e) { p = null; }
      const o = cleanOut(p); if (!o) return json(502, { ok: false, code: 'ai' });
      return json(200, { ok: true, ...o, mem: o.mem || c.mem });
    } catch (e) { return json(504, { ok: false, code: 'timeout' }); }
    finally { clearTimeout(tm); }
  }
  return json(502, { ok: false, code: 'no-model' });
};

export const config = { path: '/api/talk-ai' };
