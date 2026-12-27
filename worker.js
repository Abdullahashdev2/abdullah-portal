/* 🔐 بوّاب صغير قدّام الموقع (Cloudflare Worker)
   كل الموقع ملفات ثابتة كالعادة — بس مجلد /docs (خارطة الطريق وخطة العمل والصور)
   ما يفتح إلا لصاحب الحساب المسموح له.

   كيف يعرف إنه أنت؟
   - لما تسجّل دخول في البوابة، auth.js يحط «تذكرة» Firebase (ID token) في كوكي اسمه nw_owner على المسار /docs
   - هنا نتأكد من توقيع التذكرة بمفاتيح Google العامة + إنها لمشروعنا + ما انتهت + الإيميل متحقق منه
   - ونقارن الإيميل مع OWNER_EMAIL: «سر» (Secret) تحطه في لوحة Cloudflare، مو في الكود (المستودع عام)
   - إذا السر مو موجود أو أي شي غلط → مقفول (نفشل بأمان)

   /api/redeem و /api/ali-ai و /api/delete-me (🗑️ احذف حسابي) و /api/rawqan-ai (✨ ذكاء روقان) و /api/cloud-browser (🌐 المتصفح السحابي) → نفس دوال السيرفر بـ server/functions (كانت لـNetlify، الحين تشتغل هنا).
   أسرارها بلوحة Cloudflare: FIREBASE_SERVICE_ACCOUNT و GEMINI_API_KEY و HYPERBEAM_API_KEY (واختياري ALLOWED_EMAILS).

   /api/owner-vault → خزنة صاحب الحساب: تحفظ «صندوق» مقفول على جهازه بكلمة سر (السيرفر ما يقدر يفتحه)، وترجعه لصاحب الحساب بس.

   /api/talk-ai → شخصية تكلّمها وترد عليك (لصاحب الحساب بس، بحصة يومية)

   /api/lounge-gate + ملفات المساحة (lounge*.js و models/people) → ما تنعطى إلا بكوكي nw_lg موقّع من السيرفر (server/lib/gate.mjs)

   /docs/__owner → يرد {owner:true|false} عشان البوابة تعرف تظهر زر «خارطة الطريق» أو لا

   🧹 scheduled() → تنظيف يومي (Cloudflare Cron بـ wrangler.jsonc): الطلبات اللي ما كملت بعد سنة + عدّادات الحصة القديمة */

import redeem from "./server/functions/redeem.mjs";
import aliAi from "./server/functions/ali-ai.mjs";
import deleteMe from "./server/functions/delete-me.mjs";
import rawqanAi from "./server/functions/rawqan-ai.mjs";
import cloudBrowser from "./server/functions/cloud-browser.mjs";
import loungeOwner from "./server/functions/lounge-owner.mjs";
import ownerVault from "./server/functions/owner-vault.mjs";
import talkAi from "./server/functions/talk-ai.mjs";
import loungeGate from "./server/functions/lounge-gate.mjs";
import { GATED, check as gateCheck, readCookie as gateCookie } from "./server/lib/gate.mjs";
import { runCleanup } from "./server/functions/cleanup.mjs";

const API = { "/api/redeem": redeem, "/api/ali-ai": aliAi, "/api/delete-me": deleteMe, "/api/rawqan-ai": rawqanAi, "/api/cloud-browser": cloudBrowser, "/api/lounge-owner": loungeOwner, "/api/owner-vault": ownerVault, "/api/talk-ai": talkAi, "/api/lounge-gate": loungeGate };
const PROJECT = "abdullah-apps-dev2";
const JWKS_URL = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
const COOKIE = "nw_owner";
/* صاحب المساحة: تذكرة Google نفسها بكوكي (ما تحتاج أي سر بالسيرفر — نتأكد منها بمفاتيح Google العامة مثل /docs) */
const OWN_CK = "nw_lgo";
async function gateOk(req, env) {
  const g = await gateCheck(env, gateCookie(req), "c").catch(() => null);
  if (g && g !== "old") return g.role;
  const t = cookie(req, OWN_CK); if (!t) return "";
  const p = await verify(decodeURIComponent(t)).catch(() => null);
  return isOwner(p, env) ? "o" : "";
}

let jwks = null, jwksUntil = 0;
async function keys(fetchImpl) {
  if (jwks && Date.now() < jwksUntil) return jwks;
  const r = await fetchImpl(JWKS_URL);
  if (!r.ok) throw new Error("jwks " + r.status);
  const m = /max-age=(\d+)/.exec(r.headers.get("cache-control") || "");
  jwks = (await r.json()).keys || [];
  jwksUntil = Date.now() + Math.min(6 * 3600, m ? +m[1] : 3600) * 1000;
  return jwks;
}

const b64u = (s) => {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
};
const json = (s) => JSON.parse(new TextDecoder().decode(b64u(s)));

/* يرجّع الحمولة (payload) إذا التذكرة سليمة، وإلا null */
export async function verify(token, { fetchImpl = fetch, now = Date.now() / 1000, project = PROJECT } = {}) {
  try {
    const parts = String(token || "").split(".");
    if (parts.length !== 3) return null;
    const head = json(parts[0]), p = json(parts[1]);
    if (head.alg !== "RS256" || !head.kid) return null;
    const jwk = (await keys(fetchImpl)).find((k) => k.kid === head.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey("jwk", { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: "RS256", ext: true },
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64u(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
    if (!ok) return null;
    if (p.iss !== "https://securetoken.google.com/" + project || p.aud !== project) return null;
    if (!(p.exp > now) || !(p.iat <= now + 300) || !p.sub) return null;
    return p;
  } catch (e) { return null; }
}

export function isOwner(p, env) {
  const list = String((env && env.OWNER_EMAIL) || "").toLowerCase().split(/[,\s]+/).filter(Boolean);
  return !!(p && p.email_verified === true && list.length && list.includes(String(p.email || "").toLowerCase()));
}

const cookie = (req, name) => {
  const m = new RegExp("(?:^|;\\s*)" + name + "=([^;]+)").exec(req.headers.get("cookie") || "");
  return m ? m[1] : "";
};

const NOPE = `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>خاص</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0b14;color:#eee;font-family:system-ui,sans-serif;text-align:center}div{padding:24px}b{font-size:44px;display:block}</style>
<div><b>🔒</b><p>هذه الصفحة خاصة بصاحب البوابة.</p><p><a href="/#login" style="color:#9cf">سجّل دخول</a></p></div></html>`;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === "/api/lounge-gate" && req.method === "GET") {
      const r = await gateOk(req, env);
      return new Response(JSON.stringify(r ? { ok: true, role: r } : { ok: false }), { headers: { "content-type": "application/json", "cache-control": "no-store" } });
    }
    if (url.pathname.startsWith("/api/")) {
      const fn = API[url.pathname];
      if (!fn) return new Response(JSON.stringify({ error: "not found" }), { status: 404, headers: { "content-type": "application/json", "cache-control": "no-store" } });
      try { return await fn(req, env); }
      catch (e) { return new Response(JSON.stringify({ error: "صار خطأ بالسيرفر، جرّب مرة ثانية" }), { status: 500, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } }); }
    }
    if (url.pathname === "/docs" || url.pathname.startsWith("/docs/")) {
      const p = await verify(decodeURIComponent(cookie(req, COOKIE)));
      const owner = isOwner(p, env);
      const priv = { "cache-control": "private, no-store", "x-robots-tag": "noindex, nofollow", vary: "cookie" };
      if (url.pathname === "/docs/__owner") return new Response(JSON.stringify({ owner }), { headers: { ...priv, "content-type": "application/json" } });
      if (!owner) return new Response(NOPE, { status: 403, headers: { ...priv, "content-type": "text/html; charset=utf-8" } });
      const r = await env.ASSETS.fetch(req);
      const out = new Response(r.body, r);
      for (const [k, v] of Object.entries(priv)) out.headers.set(k, v);
      return out;
    }
    /* ملفات المساحة: بس لصاحبها وشريكه المدعو (كوكي nw_lg من /api/lounge-owner أو /api/lounge-gate). غير كذا: كأنها مو موجودة */
    if (GATED.test(url.pathname)) {
      const g = await gateOk(req, env);
      const priv = { "cache-control": "private, no-cache", "x-robots-tag": "noindex, nofollow", vary: "cookie" };
      if (!g) return new Response("Not found", { status: 404, headers: { ...priv, "cache-control": "no-store", "content-type": "text/plain" } });
      const r = await env.ASSETS.fetch(req);
      const out = new Response(r.body, r);
      for (const [k, v] of Object.entries(priv)) out.headers.set(k, v);
      return out;
    }
    return env.ASSETS.fetch(req);
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runCleanup().catch((e) => console.error("cleanup", String((e && e.message) || e).slice(0, 200))));
  },
};
