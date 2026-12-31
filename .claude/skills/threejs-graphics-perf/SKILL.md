---
name: threejs-graphics-perf
description: Required checklist for any change to 3D content, materials, lights, shadows, post-processing, particles, new worlds or models in apps/ninja-worlds (and other three.js games here). Use before adding meshes/worlds/effects, before touching makePost/applyQuality/applyLite/liteify in main.js or mat() in fx.js, and before every release with new graphics. Covers the draw-call budget, instancing/merging, material reuse, shadows, bloom budget, mobile GPUs, measuring renderer.info and the lite (TV) path.
---

# Three.js graphics performance: beautiful, but under budget everywhere

Graphics may only get prettier if a mid phone still holds 30+ fps and a smart TV still runs. Measure; never guess. Generic three.js API detail lives in the vendored `threejs-performance`, `threejs-geometry`, `threejs-lighting`, `threejs-shaders`, `threejs-postprocessing` skills (written for r188 — this repo is **r160**, see their project note).

## Budgets (per frame, the busiest view of a world)

| Thing | Phone (mid) | TV / `LITE` | Desktop |
| --- | --- | --- | --- |
| Draw calls (`renderer.info.render.calls`, main pass) | < 400 (aim 250) | < 150 | < 600 |
| Triangles | < 400 k | < 150 k | < 1.5 M |
| Shadow casters in the sun frustum | < 120 | 0 (shadows off) | < 250 |
| Texture size | ≤ 1024 (hero/close-ups 2048) | ≤ 512 | ≤ 2048 |
| Real-time lights casting shadows | 1 (the `sun`) | 0 | 1 |
| Point lights | ≤ 4 visible (`QL[].lights`) | 0 (`liteify` hides them) | ≤ 8 |
| Frame time | ≤ 33 ms (30 fps floor), target 16 ms | 30 fps lock (`lock30`) | 16 ms |

## How this codebase already saves frames (reuse, don't reinvent)

- `main.js` renderer: `LOW` (small phone) caps pixel ratio 1.3 and shadow map 1024; `QL` quality table (dpr, bloom, msaa, shadow size, soft, lights); `applyQuality(i, live)`; `qTick` auto-quality + dynamic resolution (`dynS`, floor 0.6) and `titleBench` on the title screen; `nw_qstart` remembers the level. Heavy changes (shadows) wait for the next world unless fps stays < 35 for 6 s.
- `NW_ROUGH` shader-chunk patch (quality ≥ 2): rough non-metal surfaces skip specular (~12% faster). Don't fight it with roughness 0.6x tweaks; use `nw_fullpbr` to compare.
- `LITE` / TV path: `applyLite()` + `liteify(root)` swap `MeshStandardMaterial` → cached `MeshLambertMaterial` (`liteMat`), turn shadows/sky/env off, hide `userData.far` objects and point lights, render small (`LITE_W`) and upscale. **Every new world must call through this path** (i.e. be built with normal materials so `liteify` can swap them) and mark distant decoration `userData.far = true`.
- `makePost()` (main.js) is a hand-written bloom/grade chain, only when `QL[].bloom`; `renderFrame0()` renders straight to screen when `post` is null. Keep it so: post effects are an optional layer, never required for the look.
- `mat(kind, opt)` in `fx.js` caches materials by `kind + JSON.stringify(opt)` — always get surfaces from it, never `new MeshStandardMaterial` per object. Same for sprites (`spriteCache`), `glowSprite`, `textSprite`.
- `webglcontextlost` handler reloads with a lighter quality and resumes the world. Don't remove it.

## Hard rules

1. **One material and one geometry per look, shared.** Create at module scope or through a cache; never inside a per-object loop. A colour variation is an instance colour (`InstancedMesh.setColorAt`) or vertex colour, not a new material.
2. **Repeats → `InstancedMesh`** (trees, rocks, crates, lamps, coins, crowd props). Static, unique-but-same-material scenery → `mergeGeometries` from `../saeq-albatal/lib/utils/BufferGeometryUtils.js` (see `animals.js`), merged **per area/cluster** so frustum culling still works. Set `mesh.matrixAutoUpdate = false; mesh.updateMatrix()` for anything static.
3. **Shadows are the most expensive thing on phones.** Only near, meaningful objects `castShadow` (characters, big props); ground/terrain `receiveShadow` only. Keep the sun shadow camera tight (±24 m today) and following the player. Small/far things never cast. Particles, glows, water, sky never cast or receive.
4. **Transparency is costly.** Prefer `alphaTest` cutouts over blending for foliage; additive glow sprites with `depthWrite: false`; avoid `DoubleSide` + `transparent` (two draws). Large full-screen transparent layers (fog cards, rain sheets) are fill-rate killers on TVs: disable in `LITE`.
5. **Post-processing budget:** at most bloom + grade (+ the existing god-rays uniform) on `QL[0..1]`; nothing on `LITE`/`LOW`. Each extra full-screen pass costs ~1–3 ms on a mid phone at 1.3 dpr — must be justified by a screenshot comparison and gated by quality level.
6. **Shaders:** no loops over lights or big `for` in fragment shaders on phones; precompute in vertex shader; `mediump` is fine for colour. GLSL `smoothstep(a,b,x)` needs a < b — write `1.-smoothstep(b,a,x)`. Patching `THREE.ShaderChunk` affects every material: guard with `includes()` checks like `NW_ROUGH` does.
7. **No per-frame allocation** in `simulate`/`update`: reuse `Vector3`s (`const _v = new V()` at module scope), no `new` / array spread / closures in hot loops (GC hitches look like lag).
8. **Dispose on world change.** When a world unloads, `geometry.dispose()`/`texture.dispose()` what it created (not shared cached ones). Watch `renderer.info.memory.geometries/textures` across `goWorld` round trips: they must return to the baseline.
9. **Load light.** GLB models through `GLTFLoader` + meshopt (`real-trees.js` pattern), bump `MODEL_V` when a model changes (the service worker caches `models/` forever). Textures generated in code (`fx.js surface()`) are cheaper to ship than images.
10. **Beauty upgrades go by tier.** New sky/water/fog/foliage detail ships with a cheaper fallback for `qLevel ≥ 3` and `LITE`. A world must look intentional at every level, not broken.

## Measure (do this before and after every graphics change)

`window.__G` exposes `renderer`, `scene`, `renderFrame()`, `post`, `clock`, `setLite`, `level`. With the bloom chain one frame has several `render()` calls, so count with `autoReset` off:

```js
const r = await page.evaluate(() => { const R = __G.renderer; R.info.autoReset = false; R.info.reset(); __G.renderFrame();
  const i = R.info; const out = { calls: i.render.calls, tris: i.render.triangles, geos: i.memory.geometries, tex: i.memory.textures, progs: i.programs.length };
  R.info.autoReset = true; return out; });
```

- Measure from the worst spot (hub centre, biggest crowd, storm) and from the title screen. Run once normal and once with `__G.setLite(true)` (or `nw_tv=1`).
- Also count shadow-pass cost: compare `calls` with `__G.renderer.shadowMap.enabled` on vs off.
- FPS in the swiftshader emulator is meaningless (CPU rendering); use draw calls/triangles/programs as the hard numbers there, and say that real-device fps was not measured unless it was. For a real device: Chrome remote debugging → Performance panel, or the in-game quality label (`qLabel`).
- Programs (`info.programs.length`) rising every world change means materials with unique `onBeforeCompile`/defines are being created repeatedly — cache them.

## Mobile GPU notes

- Fill rate, not vertices, is usually the limit: pixel ratio (already capped), overdraw from transparent layers, and full-screen passes. Lower dpr before removing content.
- Mali/Adreno low-end: `PCFSoftShadowMap` is costly → `QL[].soft:false` switches to PCF. Avoid many `discard` shaders over large areas.
- Smart-TV browsers: often WebGL1-class GPUs with 1080p output — that is why LITE renders 560–960 px wide and upscales. Never add a feature that only works in WebGL2 without a fallback.
- Thermal throttling: a phone that holds 60 for one minute may drop to 35 after five. The dynamic resolution handles it; don't disable it for "sharpness".

## Lessons from 18.1 (hub 504 → 375, w1 513 → 325)

- `Level.batch()` only walks into groups with `userData.batchable = true`. Any new prop builder in kit.js whose group never moves must set it. Keep moving parts out: shader discs and sprites are skipped automatically; vertex-animated meshes (banner cloth) need `userData.nobatch = true`; moving sub-groups need `userData.dyn = true`.
- Enemies and props built from many rigid pieces under one animated parent: merge same-material pieces into one mesh at build time (see `fuse()` in enemies.js). Keep the animated parents (`inner`, arms) as they are.
- Tiny meshes (radius < 0.12 m) don't need `castShadow`: their shadow is invisible at the current shadow-map resolution.
- Measure from 8 yaw angles around spawn (worst angle matters, not the average). Read the real draw list (frustum + layers + material.visible) grouped by top-level group to find the culprit, instead of guessing.
- Open worlds (valley w13, 380 m): measure a grid of points across the map (every 75 m × 4 yaws), not only spawn. In 18.2 the worst spot was 700 while spawn was 597.
- Pickups that hide piece by piece (berries: 5 per bite): group the pieces into one mesh per bite (3 bunches), not one mesh per berry. Same behaviour, a fraction of the draws.
- Live frames from a stream (the cloud browser's `frameCb`):
  - Graphics cards ignore `flipY` for an `ImageBitmap`. Set `flipY=false` and flip with `repeat(1,-1)` + `offset(0,1)`; the shader's `vMapUv` already includes the texture transform.
  - Upload the first frames normally. After that, write each frame over the same texture with `renderer.copyTextureToTexture` (texSubImage2D) instead of `needsUpdate` (a new allocation every frame).
  - When the frame size changes, `dispose()` the texture first, because its storage has a fixed size.
  - `close()` the previous bitmap one frame later, so memory is freed straight away.
  - Test it with a real render and `readPixels`: top red / bottom blue (`tools/cloud-browser/check.js`).
- Check edits with `node --input-type=module --check < file.js`: plain `node --check` on a `.js` file can miss a syntax error in an ES module.

## Before push

- [ ] Numbers before/after in the commit message or ROADMAP note (calls, tris, programs) for normal and LITE.
- [ ] Screenshots at the same camera spot before/after (phone 412×915 and TV 1920×1080), opened and judged.
- [ ] `node tools/ninja-swallow-check.js apps/ninja-worlds` ✅; world fuzz / `tools/world-check.mjs` if a world changed.

## Lessons from 88 (TV lite 2: avg calls −5–25%, w7 textures 228 → 96)
- LITE distance culling lives in `buildLiteCull()`/`updateLiteCull(dt)` (main.js): static small meshes whose projected size is under `LCUT[liteLvl][0]` px, and additive glow sprites beyond `LCUT[liteLvl][1]` m, leave camera layer 0 (`layers.disable(0)`), every 0.2 s with hysteresis. Use layers, never `.visible`: game logic owns `.visible`. Shards, items, checkpoints and portals are excluded on purpose (players look for them from far). A tired TV (`liteLvl` 3–4) culls harder.
- Anything added during play (heroes, guards, GLB models) goes through `warmNow` → `liteify` in LITE. Before 88 it kept `MeshStandardMaterial` (15–35 per view).
- `liteMat` copies are linked to the original: `color`/`emissive` are the same Color objects, and `opacity`, `emissiveIntensity`, `visible`, `transparent` and `version` are getters to the original. Game code that flashes `bodyM.emissive` keeps working in LITE. Test: set the original's emissive and look for it on the drawn mesh.
- `textSprite(text, { share: true })` shares one 768×128 canvas texture for repeated labels (guard «!» «?» «Zzz»). Never give each of 90 guards its own canvas: `uploadTextures` uploads hidden ones too.
- `liteTex` downsizes image/bitmap textures above 512 in LITE; canvases the game redraws are left alone.
- Measure LITE with every world × 8 yaws and call `__G.liteCull(lvl)` before each frame (the cull runs on a timer, so a single `renderFrame()` after a yaw change would show stale layers).
- Run-to-run noise in normal mode is real (hub 306 vs 365 between two runs of the same build): measure the old build again before blaming a change.

## Walkable shadows (w21)
- A "solid shadow" is two things: a 4-vertex strip mesh (one shared canvas material, UV offset animated) for the look, and a pool of AABB tiles in `L.boxes` + `L.dyn` for the feet. Create the pool once at world build (before `buildGrid`), hide unused tiles with `active = false`, and move live ones with `path: () => b.tgt` so `Level.update` gives them a `delta` and the player is carried when a strip slides.
- Rebuild tiles only when a strip's length or start changes by more than ~0.2–0.3 m, at most every 0.05 s; otherwise just move them. 150 tiles + 1 point light cost no extra draw calls beyond the visible strips (w21: 97–147 calls, TV 48–98).
- When placing an object that other checks measure distance to (here: "too far from لمعة → recall"), set its current position in the same step as its target. A stale position (0,0,0) made the far-check recall it the moment it was placed, but only on islands more than 55 m from the origin, so the first test island hid the bug.

## Mirror worlds (w20)
- To show a second level hanging upside down above the first, clone its static meshes into one group with `rotation.z = π` (a proper rotation, so faces stay front-facing) and leave out lights, shadows, far decor, portals and checkpoints. Mark the group `batchable` so `L.batch()` merges the copies too. Moving parts and instanced meshes get a twin under the group whose matrices are copied each visual tick.
- Billboard glows and small unlit lanterns must shrink when the camera comes within about 2 m (in the vertex shader, from the instance centre's view depth). Otherwise a camera that passes one fills the screen with a blob, which is easy to hit when the camera rolls during a flip.
- Give each `onBeforeCompile` variant its own `customProgramCacheKey`. Two materials with the same key but different shader edits share one program, so whichever compiles first wins.

## Skin detail on characters (pores, back light)
- Fine repeating detail (pores) is one small texture made in code (256², normal in RGB, height in A for roughness), sampled at `uv * scale` so one tile covers about 4 cm of real skin. No file to ship, no extra draw call.
- Measure that scale from the real skinned vertex positions (`mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld)`) on the mesh's first `onBeforeRender`, not while building it: before it is placed a model can still be in centimetres. Measured at build time, a head got 1.9 repeats instead of 13.3 and its pores showed as 5 mm bumps.
- Fade the detail out with camera distance (about 1.2 to 3 m) so far characters do not shimmer. Without tangents in the file, build the TBN from screen derivatives (`dFdx`/`dFdy`) and set `material.extensions.derivatives = true`.
- A back-light (rim) term added in the emissive stage costs nothing extra, but grazing surfaces that are really hidden (the inner side of the lips) catch it too: mask them by UV, or they glow.
- Bump the `customProgramCacheKey` when the shader changes, and check `renderer.info.programs.length` stays the same before and after.

## Steady on a phone (24.1)
- **Resize storms.** The address bar and rotation send many `resize` events. Every `setSize`/`setPixelRatio` reallocates the drawing buffer and clears it, even with the same numbers. Wait ~90 ms for quiet, skip when size and ratio did not change, and apply inside the frame that draws, or the screen flashes empty.
- **Another full page on top of the game?** Put the game to sleep completely: stop its loop, hide its DOM (infinite CSS animations keep running underneath), free its render targets and shrink its canvas to 2×2. A page opened by link should not warm up the game's shaders at all until the game is needed (long tasks at start went from 24 s to 3.4 s in the emulator).
- **120 Hz screens.** Frames that alternate between 8 and 16 ms look like stutter even at 90 fps on average. `makePacer()` in `quality-ctl.js` locks to every second frame when more than 18% of frames miss for 2 s, and tries full rate again after 2 minutes.
- **Lost graphics context.** `preventDefault()` on `webglcontextlost` lets the browser give it back. three.js re-uploads geometry and textures by itself, but anything *rendered* once (PMREM environment maps, baked cube maps) comes back empty: draw it again on `webglcontextrestored`. Test with the `WEBGL_lose_context` extension and compare pixels before and after.
- Read the container size from a `ResizeObserver`, not `clientWidth` every frame (it forces layout).
