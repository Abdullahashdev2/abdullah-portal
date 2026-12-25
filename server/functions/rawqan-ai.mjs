/* =====================================================================
   ✨ «روقان»: الذكاء السحابي (Google Gemini) يفهم وش تبي ويصمم الجو
   POST /api/rawqan-ai  { idToken, text, hour }  →  { plan: { title, mix, live, timer, night, light, why[] } }
   - المفتاح GEMINI_API_KEY سر بلوحة Cloudflare (ما يطلع للمتصفح)
   - لازم يكون مسجّل دخول (رمز Firebase) عشان ما ينسرق المفتاح بطلبات من برّا
   - الجواب نتحقق منه هنا: بس الأصوات والمشاهد اللي عندنا، والمستويات بين ٥ و١٠٠
   - لو ما اشتغل لأي سبب، التطبيق يرجع لعقله اللي على الجوال (rawqan/brain.js)
   ===================================================================== */
import { verifyUser } from '../lib/gcp.mjs';
import { aiQuota } from '../lib/quota.mjs'; /* حصة يومية لكل حساب (S-004) */

const MODELS = [process.env.GEMINI_TEXT_MODEL, 'gemini-2.5-flash', 'gemini-2.0-flash'].filter(Boolean);
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

/* نفس القائمة اللي بالتطبيق (rawqan/engine.js) */
export const SOUND_IDS = {
  r_piano: 'real piano, slow night music', r_strings: 'real warm cello/viola strings', r_harp: 'real dreamy harp', r_maqam: 'harp on Arabic maqam Bayati, calm', r_bells: 'distant soft bells', r_lullaby: 'baby lullaby',
  m_night: 'long ambient night pad (no sudden notes)', m_drone: 'deep low drone', m_ocean: 'slow ambient tide pad', bowls: 'meditation singing bowls',
  rain: 'steady rain', window: 'rain on a window', tent: 'rain on a tent', carrain: 'rain on a car roof', storm: 'distant thunder', waves: 'ocean waves', river: 'river', under: 'underwater',
  wind: 'wind', leaves: 'rustling leaves', night: 'night crickets', desert: 'desert night', fire: 'crackling fireplace', blizzard: 'snow storm outside',
  ac: 'air conditioner', fan: 'fan', dryer: 'clothes dryer', drive: 'night car drive', train: 'night train', plane: 'airplane cabin', space: 'spaceship hum',
  womb: 'womb sound for babies', shh: 'shushing for babies', heart: 'calm heartbeat', purr: 'cat purring',
  pink: 'pink noise', brown: 'brown noise', white: 'white noise', mask: 'dense sound masker', breath: 'slow breathing wave', binaural: 'delta binaural beats (headphones)',
};
const EVENTFUL = new Set(['storm', 'fire', 'bowls', 'night', 'drive', 'train', 'r_piano', 'r_harp', 'r_maqam', 'r_bells', 'r_lullaby', 'desert', 'under']);
export const LIVE_IDS = { fire: 'fireplace', rain: 'rain on a cabin window', aurora: 'aurora over a lake', moon: 'moonlit sea', camp: 'desert campfire under the milky way', snow: 'snowy cabin', forest: 'misty rain forest', candle: 'candles', deep: 'under the sea', coffee: 'steaming coffee cup by a rainy window' };
const TIMERS = [0, 15, 30, 45, 60, 120, 240, 480];

const PROMPT = (text, hour) => `You design calming sound + visual atmospheres for the Arabic relaxation app "Rawqan".
The user wrote (Arabic, often Gulf dialect): """${text}"""
Local time hour: ${hour}.
Available sounds (id: description): ${Object.entries(SOUND_IDS).map(([k, v]) => k + ': ' + v).join('; ')}.
Available live scenes for screens/TV (id: description): ${Object.entries(LIVE_IDS).map(([k, v]) => k + ': ' + v).join('; ')}.
Rules:
- Pick 1 to 5 sounds with levels 10-100. Masking annoying noise (neighbours, voices, traffic, snoring, construction) needs steady noise (pink/brown/mask) as the base, around 50-60.
- For sleep with noise or a light sleeper: no sounds with sudden events (${[...EVENTFUL].join(', ')}), and timer 0 (all night).
- live: a scene id only if a screen/TV/view/coffee/relaxing-visual fits, else null. For sleep usually null.
- timer minutes, one of ${TIMERS.join(', ')} (0 = no timer).
- night: true if the user wants to sleep now.
- title: short Arabic title with one emoji (max 30 chars). why: 1-3 short Arabic (Gulf dialect, warm, simple) reasons explaining the choice.
Return ONLY JSON: {"title":"","mix":{"id":level},"live":null,"timer":0,"night":false,"light":false,"why":[""]}`;

export function cleanPlan(p) {
  if (!p || typeof p !== 'object') return null;
  const mix = {};
  for (const [k, v] of Object.entries(p.mix || {})) if (SOUND_IDS[k] && Number.isFinite(+v)) mix[k] = Math.max(5, Math.min(100, Math.round(+v / 5) * 5));
  const ids = Object.entries(mix).sort((a, b) => b[1] - a[1]).slice(0, 5); if (!ids.length) return null;
  const light = !!p.light;
  let m = Object.fromEntries(ids); if (light) { for (const k of Object.keys(m)) if (EVENTFUL.has(k)) delete m[k]; if (!Object.keys(m).length) m = { mask: 55, pink: 30 }; }
  const timer = TIMERS.includes(+p.timer) ? +p.timer : 60;
  const s = (x, n) => String(x || '').replace(/[<>]/g, '').slice(0, n);
  return { title: s(p.title, 40) || '✨ جوّك', mix: m, live: LIVE_IDS[p.live] ? p.live : null, timer, night: !!p.night, light, why: (Array.isArray(p.why) ? p.why : []).slice(0, 3).map((w) => s(w, 160)).filter(Boolean) };
}

const tries = new Map();
const tooMany = (uid) => { const now = Date.now(), t = (tries.get(uid) || []).filter((x) => now - x < 3600e3); t.push(now); tries.set(uid, t); return t.length > 40; };

export default async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'POST only' });
  const key = String(process.env.GEMINI_API_KEY || '').replace(/^\s*GEMINI_API_KEY\s*=\s*/i, '').replace(/["'`\s]/g, '');
  if (!key) return json(503, { error: 'no key' });
  let body; try { body = await req.json(); } catch (e) { return json(400, { error: 'bad json' }); }
  const text = String(body.text || '').slice(0, 400).trim(); if (text.length < 2) return json(400, { error: 'اكتب وش تبي' });
  const user = await verifyUser(body.idToken).catch(() => null);
  if (!user) return json(401, { error: 'سجّل دخول' });
  if (tooMany(user.uid)) return json(429, { error: 'طلبات كثيرة، جرّب بعد شوي' });
  const q = await aiQuota(user, 'text');
  if (!q.ok) return json(429, { error: 'quota' });
  const hour = Math.max(0, Math.min(23, body.hour | 0));
  for (const model of MODELS) {
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 8000);
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST', signal: ctl.signal, headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ contents: [{ parts: [{ text: PROMPT(text, hour) }] }], generationConfig: { responseMimeType: 'application/json', temperature: .6, maxOutputTokens: 600 } }),
      });
      if (r.status === 404) continue;
      const d = await r.json().catch(() => null); if (!r.ok || !d) return json(502, { error: 'ai' });
      const out = d.candidates && d.candidates[0] && d.candidates[0].content && d.candidates[0].content.parts && d.candidates[0].content.parts.map((x) => x.text || '').join('');
      let p = null; try { p = JSON.parse(String(out || '').replace(/^```json|```$/g, '')); } catch (e) { p = null; }
      const plan = cleanPlan(p); if (!plan) return json(502, { error: 'ai' });
      return json(200, { plan, model });
    } catch (e) { return json(504, { error: 'timeout' }); }
    finally { clearTimeout(tm); }
  }
  return json(502, { error: 'no model' });
};

export const config = { path: '/api/rawqan-ai' };
