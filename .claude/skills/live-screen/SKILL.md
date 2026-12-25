---
name: live-screen
description: Required for EVERY important or multi-step development task in this repo (new features, agent waves, merges, releases, big fixes). The owner follows all work live on his curved «شاشة التطوير المباشرة» page and wants it kept up to date the whole time: start of the task, each milestone, each new screenshot, each merge/check, and the end. Use before starting such a task and keep using it until the task is done.
---

# Live dev screen («شاشة التطوير المباشرة»)

The owner asked (25 Dec 2026): «دعنا نعتمد شاشة العرض في اي تطوير مهمة واساسية لي … اتابع التغييرات لايڤ دائما».
So every important development task is mirrored on his live screen. It is his personal system: keep it accurate, beautiful and current.

## The page
- Artifact slug `588a2eac-ae26-464e-9da0-d5224bd75b63` (claude.ai artifact, private to the owner). Source: `tools/live-screen/index.html` (republish with `publish_files` + `base_version` if you change the page; keep the db/assets declaration).
- It reads the artifact database live (onSnapshot), so a `db_write` shows up on his screen within seconds. It can't fetch anything itself (no network from artifact pages).

## Data model (artifact db)
- `live/now`: `{updated (ISO), headline, phase, glow (#hex)}` — the big line in the middle ("٥ دفعات اندمجت، و٤ شغّالين").
- `agents/<key>`: one doc per work item (an agent, or your own lead work): `{order, icon (emoji), name, step (what it is doing NOW, simple Gulf Arabic), status: working|done|merged|paused, files, shot (/_blob/... url), shotCap, shotAt (ms), since (ms start), updated}`.
- `shots/sNN`: gallery history `{url (/_blob/...), icon, cap, ts (ms)}` — add one for EVERY image you upload, so the owner can swipe through all of them and open any one full-screen (pinch/double-tap zoom). The page also shows each agent's current `shot`.
- `feed/eNN`: event log docs `{ts (ms), t (local time label, Saudi time UTC+3, Arabic digits e.g. "٨:٥٣"), text}`; the page shows the newest 16.
- Every op on an existing doc needs `ifVersion`. Track versions in a scratch file (e.g. `ver.json`) instead of reading each time; on a version error, `db_get` and retry.

## Workflow for every important task
1. Start: add/refresh `agents/<key>` items for the task (and for each agent you launch), set `live/now` headline, add a feed event.
2. Watch: write a config (scratchpad) listing each item's worktree and screenshot dir, then run `bash tools/live-screen/watch.sh <config.json>` with the Monitor tool (re-arm on expiry). On each event run `python3 -I tools/live-screen/gather.py <config.json>`, LOOK at new shots (Read), upload good ones with `upload_asset`, update the item (`step`, `files`, `shot`, `shotAt`) and add a feed event.
3. Milestones: every merge, check result (draw calls, time check, errors), deploy, or problem → feed event + item update right away. Failures and surprises go on the screen too, honestly.
4. End: items to `merged`/`done`, final headline, stop the Monitor.

## Rules
- Simple Gulf Arabic, short lines. Times in Saudi time with Arabic digits. Take every `ts`/`updated`/`t` from `bash tools/live-screen/now.sh` (prints ms, ISO, label); never guess a time — a future time shows as a negative «قبل» on the page.
- Privacy: the owner confirmed (25 Dec 2026) that the outside guest on this page is his own second account, so FULL details and screenshots of every task (private ones included, by their real name) are fine on THIS page. Re-check `get_artifact` now and then: if new people/guests or sharing appear beyond that, hide private work (no shots, no details, only «مشروع خاص — شغّال») and ask the owner. Never put secrets, keys, emails or personal data on it.
- Images: webp ~720 px wide via `gather.py`; don't upload debug frames that look broken.
- Don't let the screen go stale while work is running: if no event arrived for a long time, still post a short progress line.
