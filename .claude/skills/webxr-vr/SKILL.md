---
name: webxr-vr
description: Required guide for anything VR/WebXR in apps/ninja-worlds (headset play "as if you are inside the game") — entering/exiting a session, the frame loop under XR, camera rig and third-person comfort, controller mapping, VR menus, the 72/90 fps budget, and testing without a headset. Use before touching renderer.xr, the frame()/requestAnimationFrame loop, the camera in main.js for VR, or adding a VR button.
---

# WebXR VR: step inside the world without feeling sick

VR must feel calm and solid: no nausea, no stutter, and the normal phone/TV game must stay exactly as it is when no headset is used. Generic three.js XR API detail: vendored `threejs-webxr` (written for r188; this repo is **r160** and has no `VRButton` in `apps/saeq-albatal/lib/` — build our own button).

## Wiring it into this codebase (state at the time of writing: not wired yet)

1. **Renderer** (`main.js`, right after `new THREE.WebGLRenderer`): `renderer.xr.enabled = true;` (harmless when no session).
2. **The loop.** `frame(now)` re-arms itself with `requestAnimationFrame(frame)` (first line of `frame`, plus the kick-off at the end of main.js). `window.requestAnimationFrame` **does not fire inside an immersive session**. Switch to `renderer.setAnimationLoop(frame)` once (it uses window rAF outside XR and the XR frame inside), and delete both `requestAnimationFrame(frame)` calls. Keep `dt` exactly as it is (`Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now;` — see `game-speed-time`, never put `//` mid-line). Then re-run `tools/ninja-time-check.js` (×1.00 at 20/60/120 Hz).
3. **Entering** (a pause-menu tile `pVR`, shown only when `navigator.xr && await navigator.xr.isSessionSupported('immersive-vr')`; needs `https` or `localhost`):
   ```js
   renderer.xr.setReferenceSpaceType('local-floor');
   renderer.xr.setFramebufferScaleFactor(0.9);           /* BEFORE setSession; changing later only warns */
   const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] });
   await renderer.xr.setSession(s); s.addEventListener('end', onVrEnd);
   ```
   Must be called from a user gesture (the tile's click). Exiting: `renderer.xr.getSession()?.end()`.
4. **While presenting** (`renderer.xr.isPresenting`): set `post = null` (the custom `makePost()` bloom chain renders to its own targets and breaks stereo — `renderFrame0()` then renders straight to the XR framebuffer); skip `qTick` dynamic resolution and `resize()` (`setPixelRatio`/`setSize` are not allowed while presenting); apply a VR quality preset (like `QL[3]`: no bloom, shadow 1024 or off, `lights:false`); disable `G.shake` and FOV kicks (`sprintFov`). Restore everything in `onVrEnd` (call `applyQuality(qLevel)`, `resize()`).
5. **Camera rig.** The headset overwrites `camera.position/quaternion` every frame. Put `camera` in a `rig = new THREE.Group()` (camera is currently added to `scene` directly: `scene.add(camera)`), and in XR move/rotate the **rig**, never the camera. The normal `cam` follow logic keeps driving the camera outside XR.
6. **Audio follows the head:** `sfx.ear = camera` today; in XR set `sfx.ear = renderer.xr.getCamera()` so `Sound.S()` pans by head direction, restore on exit.
7. **DOM is invisible in immersive VR.** HUD, `say()` toasts, guides and the pause menu need a 3D panel: a `CanvasTexture` plane 1.6–2 m in front of the rig (re-centred on open, not head-locked), text drawn with `textSprite`-style canvas, pointer = controller ray (`raycaster.ray` from the controller's `matrixWorld`), select = trigger. `G.guide` cards must also pause the game in VR.

## Comfort rules (hard)

1. **Third-person is the default**: the rig floats behind and above the hero (≈ 3.5 m back, 1.8 m up), follows position with smoothing `1 - Math.pow(1 - k, dt*60)` and **never rotates on its own**. First-person is an opt-in setting with the vignette forced on.
2. **Turning = snap turn** on the right stick X: 30° steps (option 45°), 0.25 s cooldown, re-arm when the stick returns under 0.3. Optional smooth turn ≤ 90°/s only as a setting, vignette on.
3. **Comfort vignette** while the view moves artificially (rig speed > 0.5 m/s or turning): a black ring mesh attached to the camera, inner radius shrinking with speed, opacity eased with `dt`. Settings: off / light / strong (default light).
4. **Never take control of the head:** no camera shake, no cutscene camera moves, no forced look-at, no FOV changes, no roll. Cinematic beats → 150 ms fade to black, move the rig, fade in.
5. **Stable horizon and ground:** keep the rig level; when the hero falls/flies far, ease the rig vertically (max ~4 m/s) or fade-teleport — no sudden vertical drops. Strong dark/bright flashes (lightning, explosions) are dimmed in VR.
6. **Scale:** 1 unit = 1 m, eye height comes from `local-floor` (do not add 1.6 m to the rig y).
7. Sessions longer than 20 min: suggest a break with a calm panel, never interrupt combat.

## Frame budget

| Device | Refresh | Budget per frame (both eyes) |
| --- | --- | --- |
| Quest 2 | 72 Hz (90 optional) | 13.9 ms |
| Quest 3 / Pico 4 | 90 Hz | 11.1 ms |

Missing the budget is far worse than on a phone (judder causes sickness). r160 has no multiview, so the scene is drawn **once per eye**: keep the main pass under **200 draw calls** (half the phone budget), triangles < 300 k, one shadow map ≤ 1024 or none, no full-screen passes, `setFoveation(1)`. Use `liteify`-style cheap materials on far scenery (see `threejs-graphics-perf`).

## Controller mapping (xr-standard gamepad)

XR controllers are **not** in `navigator.getGamepads()`; read `renderer.xr.getSession().inputSources` each frame, `src.handedness` + `src.gamepad`. Feed the result into the same place as the gamepad in `readInput()` (main.js), so every action works without new game code.

| Input | Index | Game action |
| --- | --- | --- |
| Left stick | `axes[2]`, `axes[3]` (forward is negative) | move (`ix`, `iy`), relative to the **head yaw** |
| Right stick X | `axes[2]` | snap turn |
| Right stick Y | `axes[3]` | camera distance (third-person) |
| Trigger | `buttons[0]` | attack / select in menus |
| Grip | `buttons[1]` | act / grab / carry |
| A / X | `buttons[4]` | jump |
| B / Y | `buttons[5]` | roll / back in menus |
| Stick press (left) | `buttons[3]` | sprint toggle |
| Menu button | (system, left) | pause → `togglePause(true)`; listen to `session` `select`/`squeeze` events for menus |

Use dead zone 0.18 (same as `readInput`), edge-detect buttons with a prev map. Haptics: `src.gamepad.hapticActuators?.[0]?.pulse(0.4, 40)` on hits/landing, mirroring the phone `vib` setting.

## Testing without a headset

- Non-XR path unchanged (most important): `node tools/ninja-swallow-check.js apps/ninja-worlds`, `tools/ninja-time-check.js` and `tools/ninja-body-check.js` (copy to scratch and change the port if 8080 is taken), and phone/TV screenshots.
- No `navigator.xr` (Playwright Chromium): the VR tile must be hidden and nothing must throw.
- Logic tests: inject a fake session in a Playwright `addInitScript` (`navigator.xr = { isSessionSupported: async () => true, requestSession: … }`) only to test the button/mapping code paths; feed fake `inputSources` objects into the mapping function and assert `ix/iy`/actions.
- Desktop emulation: the "Immersive Web Emulator" browser extension, or the `iwer` runtime in a separate scratch test page (never imported by the game — no npm in the game).
- Real headset: Quest Browser on the deployed `https` preview, or `adb reverse tcp:PORT tcp:PORT` and open `http://localhost:PORT/apps/ninja-worlds/`. Report honestly when no real headset was used.
