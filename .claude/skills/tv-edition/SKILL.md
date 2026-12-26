---
name: tv-edition
description: Required guide for anything that must run well on a TV (cheap Android TV / Google TV sets with 1.5–2 GB RAM and a weak GPU, TV browsers and WebViews) — the TV edition page /tv/ (tv/index.html + tv/tv.js, bridged by tvhome.js), the TV remote layer in apps/portal-sdk.js, روقان's live scenes and their TV video loops, the game's lite path, tvcheck.html, remote/D-pad navigation and 10-foot layout. Use before changing what a TV shows, adding animated backgrounds, WebGL scenes, videos, blur/shadow effects, or TV detection, and before every release that touches TV.
---

# TV edition: smooth and sharp on a weak TV

A cheap smart TV is a weak phone with a big, sharp screen: little RAM, a slow GPU, an old browser — **and a strong hardware video decoder**. Design for that shape, not for a desktop.

## The core idea: the video chip is strong, the GPU is weak

- Most Android TV chips decode 4K video (H.264 4K30, HEVC 4K60, often VP9/AV1) in dedicated hardware at almost no cost. The same chip's GPU struggles to draw even a 1080p full-screen shader at 30 fps.
- So on TV, **heavy moving visuals are pre-rendered video**, not live drawing: render our own scene offline at 4K on a strong machine, encode a seamless loop, and let the TV's decoder play it. Light UI (clock, buttons, text) stays HTML on top.
- Live WebGL on TV only when `tvcheck.html` on that TV shows high precision ✅ and ≥ 28 fps at 1080p for that scene.

## Shader precision (the «blocky water, striped moon» bug)

- Many TV GPUs have no `highp` in fragment shaders, or treat `mediump` as real 16-bit floats (~3 significant digits). Hash noise like `fract(p*.1031)`, large time values (`T` in the hundreds or thousands) and large world coordinates then break into grids, stripes and stepped motion.
- Rules for any shader that may run on a TV: keep `T` small (wrap it and pass phases such as `sin`/`cos` from the CPU), keep coordinates near 0, avoid hashing big numbers, and check `getShaderPrecisionFormat(FRAGMENT_SHADER, HIGH_FLOAT).precision` — 0 means no highp.
- If a scene needs precision the TV lacks, use its video loop instead.

## Video loops (روقان on TV)

- Source: our own scene, rendered frame by frame at 3840×2160 (headless Chromium renders a روقان 4K frame in about 0.8 s on CPU), never footage we don't own.
- Seamless: render `L + X` seconds and cross-fade the last `X` seconds (1–2 s) into the first, so the loop point has no jump.
- Shipped files per scene (`rawqan/live/vid/`): `<id>.4k.mp4` HEVC Main 4K30 (`-tag:v hvc1`, CRF 24), `<id>.hd.mp4` H.264 High 1080p30 (CRF 20, level 4.2) for every other device, and `<id>.webp` (1920×1080 first frame: video poster and the TV home background). `yuv420p`, `-movflags +faststart`, 2 s closed GOP, no audio track (sound comes from روقان's own mixer). Add an H.264 4K file only if a real TV shows it lacks HEVC (tvcheck tells).
- Build them with `tools/rawqan-video/build.sh [ids]` (resumable; keep the cross-fade frames lossless PNG, because re-encoding them as JPEG makes a small colour jump at the loop point). `seam.py` must print OK. After a re-render, bump `VID_V` in `rawqan/live.js` (the files are cached a week by `_headers`).
- In `rawqan/live.js`: `wantVid()` picks video on TV (`isTV()`), on GPUs without fragment `highp`, when WebGL is missing or fails, when the adaptive scaler drops a big landscape screen under 1.3 MP, or when the user picks «🎬 فيديو 4K». `vidPick()` asks `canPlayType` + `mediaCapabilities` once for smooth HEVC 4K, else HD. A video error falls back 4K → HD → live drawing for that scene. Warmth/brightness are two cheap overlay layers and speed is `playbackRate`; the GL loop draws nothing while the video plays.
- Cloudflare static assets allow at most 25 MiB per file: keep each loop under that (tune CRF / length), or move long loops to R2.
- Play with one `<video muted playsinline loop>` at a time; on close remove `src` and call `load()` to free the decoder. The service worker already skips `.mp4` and range requests — keep it that way.

## Weight budget on TV

- No `backdrop-filter`, no full-screen `filter: blur()`, no large or animated `box-shadow` on TV paths: each one makes the GPU redraw big areas every frame.
- Animate only `transform` and `opacity`; at most one moving full-screen layer.
- Images at the size they are shown (the TV's CSS viewport is often 960×540 at dpr 2); WebP; lazy-load what is off screen.
- One WebGL context at a time; dispose renderers and textures when leaving; never keep a hidden iframe or video running.
- Watch memory: a 1.5 GB TV kills the tab silently when it runs out (the page reloads or goes white).

## 10-foot layout and the remote

- Body text about 28–32 px at 1080p, never under 24 px; titles larger. Keep everything inside a 5% safe margin (overscan).
- One clearly focused element at all times: thick, high-contrast ring or lift (not colour alone). Initial focus on every screen.
- Arrows move to the nearest element in that direction; rows remember their last item; Back always goes back one level.
- No hover, tooltips, tiny close buttons or text input where a choice, QR code or phone link works instead.
- Avoid pure white full-screen backgrounds (glare in a dark room) and thin 1 px lines (shimmer).

## Opening the TV edition

- The owner decided: the TV home opens only when asked (its button or `?tv=1`) and is not remembered. A dedicated TV link the owner bookmarks on the TV follows that rule; never auto-switch a phone or computer into it.
- The TV home is its own light page, **`/tv/`** (`tv/index.html` + `tv/tv.js`, classic ES5-style JS for old TV browsers). It loads only `config.js` and small images (`assets/covers/*-sm.webp`, `tv/img/*.webp` 480×270), never the portal's scripts. `tvhome.js` is only a bridge: the portal button and `/?tv=1` go to `/tv/`, and opening the normal portal clears the tab flag.
- Rows: apps (from `PORTAL.apps`), the ten روقان scenes (open `/rawqan/?live=<id>` directly), tools (tvcheck, normal portal, reload). Each row remembers its item; the place is kept in `sessionStorage tv:pos`. Sizes come from `html{font-size:calc(100vh/36)}`, so 960×540, 1080p and 4K look the same; above 2400 CSS px the transitions are off (software raster).
- Apps open as full pages with `?tv=1&from=tv`, and `/tv/` sets `sessionStorage midar_tv=1` for the tab (both count, only at top level, never inside the portal iframe):
  - the game: light mode on (unless the player turned it off: `nw_tv=0`), a «📺 قائمة التلفزيون» tile and pause button, Back on the title goes to `/tv/`, and during play a history guard makes the browser's Back open pause instead of leaving.
  - روقان: `TV_LINK` counts as a TV (video loops), no `backdrop-filter` (`.tvlink`), closing a scene or «مدار» goes to `/tv/`.
  - every other app: `apps/portal-sdk.js` adds remote navigation (arrows → nearest visible or scroll-reachable element, OK clicks non-buttons, Back → `/tv/`, a two-tone focus ring). An app with its own keys sets `window.PortalTVNav = () => false` (always, or only on its play screen, like رحّال while driving).

## The game on TV (LITE)
- Opened from `/tv` the game starts in LITE (`TV_LINK`). LITE renders 440–960 px wide and the TV scales it up; it swaps materials to Lambert, turns shadows, sky, env and post off, and (88) hides small far meshes and far glows through camera layers, scaled with the adaptive level. Budget and method: `threejs-graphics-perf` («Lessons from 88»).
- Still over the TV budget after 88: w7 ship (244), w2 (194), hub (183) at the worst yaw, and w13's triangles (580k). Next steps there, not new effects.

## Verify before push

1. Open `tvcheck.html` on the real TV (photo of the full screen): precision, codecs, 4K clip playback (dropped frames), روقان live fps, game fps.
2. In Playwright: 960×540 at dpr 2, 1920×1080 and 3840×2160; CPU throttled ×6 (`Emulation.setCPUThrottlingRate`); no horizontal overflow; remote-only navigation reaches every button.
3. Say plainly what was not tested on a real TV.
