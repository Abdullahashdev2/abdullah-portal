---
name: game-security
description: Required checklist for any change that touches saves, unlocks/paid content, access codes, multiplayer/PeerJS messages, voice/video calls, uploaded files (GLB characters, JSON world files), the service worker, headers/CSP, Cloudflare worker/server functions, Firebase rules, or anything that renders user/peer text in apps/ninja-worlds and the portal. Use before such edits and before every release. For a full audit use security-audit-and-action-plan.
---

# Game security: a public-repo, client-side game that still keeps what matters safe

The repo is **public** and the game runs in the player's browser. Anyone can read every line of client code and change anything in their own browser. Security here means: no secrets in the client, the server decides what is paid, players can't hurt each other, and everything important can be restored quickly.

## What can and cannot be secret

| Can be public (it is anyway) | Must never be in the repo or client |
| --- | --- |
| All game code, worlds, story, cheat words, puzzle answers | Firebase service account JSON (`FIREBASE_SERVICE_ACCOUNT`) |
| Firebase web config in `config.js` (the web `apiKey` is an identifier; protection comes from `firestore.rules` + Auth) | `GEMINI_API_KEY` or any AI/payment/API key |
| World tiers `TIERS` in `worlds.js`, `allowed()` | `OWNER_EMAIL`, `ALLOWED_EMAILS`, personal emails/phones/names |
| Hashes of access codes (if salted server-side) | Plain access codes, admin passwords, tokens, `.dev.vars`, `.wrangler/` |

- Secrets live **only** in Cloudflare (Workers → Settings → Variables and Secrets, type *Secret*) and are read by `worker.js` / `server/functions/*.mjs`. Local dev: `.dev.vars` (git-ignored). If a secret ever lands in a commit: rotate it first (history is public and cached), then remove it.
- Before every commit: `git grep -nE "BEGIN PRIVATE KEY|private_key|AIza[0-9A-Za-z_-]{30}|sk-[A-Za-z0-9]{20}|ghp_|xox[bp]-"` must only show the known public Firebase web key; plus the project's personal-data grep from the agent rules.
- "Hidden" client features (a secret world, an unreleased social mode) are **not** secret once shipped in the public repo — ship them behind a server entitlement or keep them on an unpublished branch/private storage (`private-worlds/` is git-ignored).

## Paid content and unlocks: the server decides

- Flow (`docs/ACCESS.md`): code → `/api/redeem` (Cloudflare worker → `server/functions/redeem.mjs`) verifies the Firebase ID token, checks the code's sha256, rate-limits (8 / 10 min), writes `entitlements/{uid}`; `firestore.rules` forbid client writes there (`allow write: if false`). Paid world *files* in Firestore `worlds/{wid}` are readable only with the entitlement.
- The client `allowed(id)` is a **UI hint**, not protection: anything shipped as plain JS in the repo is effectively free to a determined user. Real paid content must be data the server only sends after checking the entitlement.
- Never add client-only unlock checks for money (localStorage flags, hidden URL params, code lists in JS). Never trust `SAVE` for purchases.
- Cheats (`CHEAT`, session-only, never saved) are fine because they block stars/progress (`if (CHEAT.on) …`). Keep that invariant.

## Saves: integrity and recovery

- `SAVE` lives in `localStorage` `ninja_worlds_v1` and is mirrored to Firestore `users/{uid}/progress/ninja-worlds` via `Game.save` (`apps/portal-sdk.js`); rules allow only the owner and `< 50` fields.
- Local saves can be edited by the player: that's acceptable for single-player progress. Do not build leaderboards/prizes on client numbers without server validation (bounds, rate, plausibility).
- **Every load is defensive:** `JSON.parse` in `try`, then validate types and ranges (numbers finite and clamped, arrays capped, unknown keys dropped, ids checked against `WORLDS`). A corrupted save must never crash the game or loop the loader.
- **Backups:** before migrating a save format, write the old blob to `ninja_worlds_v1_bak` (keep the last 2), include a `ver` field, and make migrations idempotent. Cloud copy wins only when it has more progress (current rule: more shards) — keep that "never go backwards" rule.
- Offer export/import of the save as a file (JSON, validated on import) so a player can restore after clearing the browser.

## Multiplayer / PeerJS messages (`net.js`)

Every message from a peer is untrusted input, even from a "friend".

- Today `onData(d, cn)` switches on `d.t` and applies fields directly (`dmg` → `player.damage(d.n, …)`, `welcome`/`world` → `loadNet(d.world)`, `s` snapshots spawn enemies from `d.defs`, `ev` changes enemies). When you touch it, add a single validator first:
  - `d` must be a plain object with a known `t`; drop everything else silently.
  - Numbers: `Number.isFinite`, clamped to world bounds; damage clamped (e.g. 0–3) and rate-limited (≥ 0.5 s apart); arrays capped (`defs.length ≤ 64`, `e.length ≤ E.list.length + 8`); strings sliced (names ≤ 16 chars, already done for `hello`) and rendered only with `textContent`/canvas text, never `innerHTML`.
  - World ids: only if `WORLDS[id]` exists **and** `allowed(id)` for the local player — a host must not be able to push a guest into paid content they don't own, and vice-versa.
  - Rate-limit per connection (e.g. ≤ 30 messages/s, drop and disconnect beyond 200/s).
- The host is the authority; the guest only sends intents (`ev`). Keep it that way.
- Room ids are `abdnw-room-<4 digits>` on the public PeerJS server: guessable, so the host's **accept/deny** prompt is the real gate — never auto-accept. For voice/video or "partner" rooms, use longer random ids (≥ 128-bit, `crypto.getRandomValues`), explicit consent for mic/camera, a visible "live" indicator, and one-tap leave/block. Never record without consent. Treat links shared into a shared screen/cinema room as untrusted (open in a sandboxed `<iframe sandbox>` or a new tab, never inject HTML).

## Paid outside services (the cloud browser, `/api/cloud-browser`)

- The service key (`HYPERBEAM_API_KEY`) lives only in the Cloudflare secrets, and only the server sends it, only to `engine.hyperbeam.com`. Never in the page, the repo or a log.
- Opening a session costs money, so it is **owner only**: a valid Firebase ID token, `emailVerified === true` and an email in `OWNER_EMAIL`. Fail closed when either secret is missing. Rate-limit per user.
- Every session gets hard timeouts (inactive / offline / absolute) so a forgotten tab cannot run up a bill. The client also ends the session on off and on a real page exit (`pagehide` with `persisted === false`, via `sendBeacon`), and refreshes its token so "off" still works hours later.
- Check the service's reply before passing it to the page: a UUID session id, and an `https://*.hyperbeam.com` embed link only.
- The join link a partner sends over P2P is checked again on the other side (`embedOk`: https, that host family, no user/password). It grants control of the browser, so it travels only over the encrypted data channel, never in a URL or a room id.
- Start URLs and typed addresses: http/https only, with no credentials in the URL; anything else becomes a plain search.
- The vendored client (`vendor/hb-web.js`) is unchanged from npm (hash in the commit message), and its MIT credit is in `terms.html`. If a CSP is added later, it needs `connect-src`/`media-src` for `https://*.hyperbeam.com` plus the vendor's fallback relay.

## Files players upload or load

- GLB characters (`applySkin` → `skin.load(buf)`): check size (e.g. ≤ 25 MB), magic bytes `glTF`, parse in `try`, cap vertices/bones/textures, dispose on failure; never execute anything from the file.
- JSON world files (`worldfile.js`, `?w=` → `data/<name>.json`): always pass through `checkWorld` (worldcheck.js) and the `hex()`-style strict parsers; allow only `[a-z0-9_-]` names (no `../`, no full URLs) and cap counts/sizes.
- Images/text from players (names, notes, story text): `textContent`, canvas text or sanitised; length-capped.

## Browser hardening

- **No `eval`, `new Function`, `setTimeout("string")`, or `innerHTML`/`insertAdjacentHTML` with any peer/user/file/URL data.** `innerHTML` with our own constant strings and `icon()` SVGs is fine (many exist in main.js); the moment a variable from outside appears, switch to `textContent` or build nodes.
- `postMessage`: always check `event.origin` against an allowlist and validate `event.data` shape; send with an explicit target origin, never `'*'` for anything sensitive.
- URL params (`w`, `name`, `story`, `stream`, `install`): treat as untrusted; whitelist values.
- **CSP:** `_headers` now sends HSTS, `Permissions-Policy` (geolocation stays `(self)`: the car game uses GPS) and a safe CSP step 1 (`frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'`). Step 2 (a script allowlist) is still open: test in Report-Only first. The game needs `www.gstatic.com` (Firebase), `0.peerjs.com`, video embeds and `*.hyperbeam.com` + the vendor relay; inline `<script type="importmap">` needs a hash. Check every page with the `_headers` block applied (a Playwright route that adds the headers) before shipping a header change, and grep the apps for the feature you block first (blocking geolocation would have broken «صاعق البطل»).
- Third-party scripts: vendored in `lib/` with licences (`lib/LICENSES.txt`), never hot-linked from CDNs at runtime.
- **Service worker (`sw.js`):** same-origin GET only (keep), `models/` and `sfx/` cache-first — bump `MODEL_V` / cache name on change; never cache `/api/*`, auth pages or anything user-specific; a broken SW must be recoverable (network-first for HTML, `skipWaiting` + `clients.claim` already there).

## Incident recovery (game version)

1. **Contain:** turn off the affected feature (server flag or quick revert deploy), revoke the leaked key / disable the access code.
2. **Rotate:** every secret that might be exposed (Cloudflare secrets, Firebase service account, AI keys); re-deploy.
3. **Investigate:** Cloudflare logs, Firestore usage, git history (`git log -p -S <string>`).
4. **Restore:** redeploy the last good commit (`git revert`, never force-push over evidence); restore Firestore from export; players restore saves from cloud/backup/export.
5. **Tell** affected players/owner plainly; note it in `docs/security/SECURITY_ACTION_PLAN.md`.
6. **Lesson:** add a check (tool, grep, rule) so it can't happen again.

## Server limits and cleanup (19.1)

- AI endpoints (`ali-ai`, `rawqan-ai`) call `aiQuota(user, kind)` from `server/lib/quota.mjs` after sign-in and before the paid call: a daily count per account plus a cap for everyone, in Firestore `quota/{uid}` (no client rule = locked). Limits come from env vars `AI_DAY_*`. A new paid endpoint must do the same.
- Error replies are generic for everyone; details (key shape, the provider's message) only for a verified `OWNER_EMAIL`, and in `console.error` without the key.
- Writes that read-modify-write a document (entitlements, counters) use `ifUpdateTime`/`ifMissing` and retry; `tools/access-test.mjs` has the race tests.
- Sensitive actions (account deletion) need a recent sign-in: the server checks `auth_time` (10 min), the client re-authenticates first (Google popup or password) before deleting anything.
- Daily cleanup runs from a Cloudflare Cron (`wrangler.jsonc` → `triggers`, `scheduled()` in `worker.js`, `server/functions/cleanup.mjs`): unfinished requests after a year, old quota docs. Keep the privacy page promises and this job in sync.
- `firestore.rules` changes are tested on the emulator (`tools/rules-test`, firebase-tools@13 with Java 21) and only take effect after the owner publishes them in the Firebase console: say so every time.

## Before push

- [ ] No secrets/personal data in the diff (greps above).
- [ ] New peer messages / files / URL params validated (type, range, length, rate, allowlist).
- [ ] No new `innerHTML`/`eval` with outside data; `postMessage` origin checked.
- [ ] Paid/unlock logic enforced server-side; client only hints.
- [ ] Save changes: versioned, backed up, migration tested from an old save and a corrupted save.
- [ ] `node tools/ninja-swallow-check.js apps/ninja-worlds` ✅; `node tools/access-test.mjs` when access/redeem changed.
