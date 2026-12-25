/* =====================================================================
   🪄 «رسمات علي»: إعادة رسم الرسمة بالذكاء الاصطناعي (Google Gemini)
   - المفتاح محفوظ في متغيّر البيئة GEMINI_API_KEY في Cloudflare كـSecret (ما يظهر للمتصفح)
   - ما يقبل إلا أفراد العائلة المسجّلين في البوابة (نتحقق من رمز Firebase)
   - اختياري: ALLOWED_EMAILS = قائمة إيميلات مسموحة (مفصولة بفواصل)
   - اختياري: GEMINI_IMAGE_MODEL لتغيير النموذج
   - حصة يومية لكل حساب (lib/quota.mjs) عشان ما ينصرف المفتاح (S-004)
   - رسائل الخطأ عامة للكل؛ التفاصيل (شكل المفتاح، رد Google) لصاحب البوابة بس وبسجل السيرفر (S-010)
   ===================================================================== */
import { verifyUser } from '../lib/gcp.mjs';
import { aiQuota } from '../lib/quota.mjs';

const MODELS = [process.env.GEMINI_IMAGE_MODEL, 'gemini-2.5-flash-image', 'gemini-2.5-flash-image-preview'].filter(Boolean);

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });


const PROMPT = (name, extra) => `Redraw this child's hand-drawn pencil sketch as a finished, full-colour anime / cartoon character illustration, like a character from a modern animated series or video game.
Keep the SAME character as in the sketch: the same face, hairstyle, eyes, expression, accessories and clothing details — stay faithful to the child's design and spirit, just finish it professionally.
Complete everything the sketch is missing so it becomes a full character: full body from the top of the head to the feet, standing upright, front view, arms held slightly away from the body, legs slightly apart, both hands and both feet clearly visible.
Clean confident line art, vibrant cel shading, friendly and family-appropriate.
Plain pure white background (#FFFFFF), no text, no logo, no frame, no ground shadow, no other objects or characters.${name ? `\nThe character is called "${name}".` : ''}${extra ? `\n${extra}` : ''}`;

async function callGemini(key, model, b64, mime, prompt, withRatio) {
  const body = { contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: mime, data: b64 } }] }], generationConfig: { responseModalities: ['IMAGE'] } };
  if (withRatio) body.generationConfig.imageConfig = { aspectRatio: '2:3' };
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 55000);
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: 'POST', signal: ctl.signal, headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body) });
    const text = await r.text(); let d = null; try { d = JSON.parse(text); } catch (e) { }
    if (!r.ok) return { error: (d && d.error && d.error.message) || text.slice(0, 300), status: r.status };
    const parts = (d && d.candidates && d.candidates[0] && d.candidates[0].content && d.candidates[0].content.parts) || [];
    const img = parts.find(p => p.inlineData || p.inline_data);
    if (!img) { const why = (d && d.candidates && d.candidates[0] && d.candidates[0].finishReason) || (d && d.promptFeedback && d.promptFeedback.blockReason) || 'no image'; return { error: 'ما رجعت صورة: ' + why, status: 422 }; }
    const x = img.inlineData || img.inline_data; return { image: x.data, mime: x.mimeType || x.mime_type || 'image/png' };
  } finally { clearTimeout(tm); }
}

/* وصف شكل المفتاح المحفوظ (بدون ما نكشف منه شي) — لصاحب البوابة بس */
export function keyHint(key) {
  if (!/^AIza/.test(key)) return 'القيمة المحفوظة مو مفتاح Gemini' + (/^gen-|^proj/i.test(key) ? ' (يشبه اسم المشروع)' : /^gemini/i.test(key) ? ' (يشبه اسم المفتاح)' : '') + '. المفتاح الصحيح يبدأ بـ AIza وطوله 39';
  if (key.length !== 39) return 'طول المفتاح المحفوظ مو 39 حرف — يمكن نقص أو زاد عند النسخ';
  if (key.includes('.')) return 'المفتاح فيه نقاط — يمكن نسخت النسخة المختصرة من القائمة';
  return '';
}
const BUSY = 'الرسم بالذكاء الاصطناعي مو متاح الحين، جرّب بعد شوي';
const isOwner = (u) => u.verified && String(process.env.OWNER_EMAIL || '').toLowerCase().split(/[,\s]+/).filter(Boolean).includes(u.email);

export default async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'POST only' });
  let body; try { body = await req.json(); } catch (e) { return json(400, { error: 'bad json' }); }
  const user = await verifyUser(body.idToken).catch(() => null);
  if (!user) return json(401, { error: 'سجّل دخول في البوابة أول' });
  const allow = (process.env.ALLOWED_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  if (allow.length && !allow.includes(user.email)) return json(403, { error: 'هذي الميزة لأفراد العائلة المسموح لهم فقط' });
  const owner = isOwner(user);
  // tolerate the usual paste mistakes: spaces, new lines, quotes, "GEMINI_API_KEY=" prefix
  const key = String(process.env.GEMINI_API_KEY || '').replace(/^\s*GEMINI_API_KEY\s*=\s*/i, '').replace(/["'`\s]/g, '');
  if (!key) return json(503, { error: owner ? 'المفتاح GEMINI_API_KEY مو مضاف بعد: Cloudflare ← Settings ← Variables and Secrets' : BUSY });
  const m = /^data:(image\/(png|jpeg|webp));base64,(.+)$/.exec(body.image || '');
  if (!m) return json(400, { error: 'الصورة غير صالحة' });
  if (m[3].length > 6_000_000) return json(413, { error: 'الصورة كبيرة' });
  const q = await aiQuota(user, 'images');
  if (!q.ok) return json(429, { error: q.who === 'all' ? 'خلصت رسمات اليوم للكل — ترجع بكرة 🌙' : `خلصت رسماتك اليوم (${q.limit}) — ترجع بكرة 🌙` });
  const prompt = PROMPT(String(body.name || '').slice(0, 40), String(body.extra || '').slice(0, 200));
  let last = null;
  for (const model of MODELS) {
    for (const withRatio of [true, false]) {
      try { const r = await callGemini(key, model, m[3], m[1], prompt, withRatio); if (r.image) return json(200, { image: `data:${r.mime};base64,${r.image}`, model, left: Math.max(0, q.limit - q.used) }); last = r;
        if (r.status === 404) break;
        if (/api key/i.test(r.error || '')) { console.error('ali-ai: key refused'); return json(503, { error: owner ? 'مفتاح Gemini مرفوض من Google. ' + (keyHint(key) || 'انسخه من جديد كامل من aistudio.google.com وحطه كـSecret بـCloudflare بدون مسافات') : BUSY }); }
        if (r.status === 422) return json(422, { error: 'ما قدرنا نرسمها — جرّب رسمة ثانية أو صورة أوضح' });
        if (r.status !== 400) { console.error('ali-ai', r.status, String(r.error || '').slice(0, 200)); return json(r.status === 429 ? 429 : 502, { error: owner ? String(r.error || '').slice(0, 300) : BUSY }); } }
      catch (e) { const slow = e.name === 'AbortError'; console.error('ali-ai', slow ? 'timeout' : String(e.message || e).slice(0, 200)); return json(504, { error: slow ? 'الذكاء الاصطناعي تأخر كثير، جرّب مرة ثانية' : BUSY }); }
    }
  }
  console.error('ali-ai: all models failed', last && last.status);
  return json(502, { error: owner && last && last.error ? String(last.error).slice(0, 300) : 'فشل التوليد، جرّب مرة ثانية' });
};

export const config = { path: '/api/ali-ai' };
