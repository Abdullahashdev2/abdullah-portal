---
name: game-body-qa
description: Required checklist for any change to character animation, physics, contact (grab/hang/climb/drag/punch), or new characters/enemies in apps/ninja-worlds (and other 3D games here). Use before editing skin.js, guards3d.js, player.js poses, enemies.js movement, or handIK in main.js, and before every release of such changes.
---

# Game body QA: realistic bodies, no visible mistakes

The game is meant to look professional. A child should not be able to spot a body mistake.

## Hard rules

1. **Contact is real.** Hands must reach what they hold (ledge, bar, guard's neck or armpits, punch target), within 0.12 m. Feet stand on the ground, and bodies lie on the ground, not in the air.
2. **Layered motion.** The head and chest lead a turn, and the hips and legs follow. The body leans briefly when it speeds up and settles back with a small overshoot when it stops. The whole body never moves as one rigid block.
3. **Alive, not static.** A hanging body swings slightly under the hands and breathes, with relaxed legs. Shimmying is hand over hand, with only one hand moving at a time.
4. **Enemies** walk on real floor, are blocked by real walls, and can reach edges.
5. **Performance:** under 400 draw calls and over 30 fps on a phone.

## Technical traps already hit (do not repeat)

- **Additive bone edits accumulate.** three.js `AnimationMixer` does not rewrite a bone when the clip value has not changed. Any procedural rotation (`rotW`, `aimBone`, IK) must restore the saved clip pose before `mixer.update`, then re-save the pose after it (see `Skin.touch/saved` in skin.js and `R.sv` in guards3d.js). Skipping this folded the hero in half while walking (10.1 → 10.2).
- **The pelvis "up" axis differs per rig.** Quaternius/UE rigs use Z up. When stripping root motion, use `flatHips()`: freeze horizontal motion but keep the vertical drop. Getting this wrong made sleeping guards float 1 m above the ground.
- **Clips already contain lean.** Sprint already leans forward, so do not add a speed-based lean on top. Lean only from acceleration.
- **A visual roll written into `h.root.quaternion` leaks into the Euler angles.** three.js keeps `rotation` and `quaternion` in sync, and player.js only resets `rotation.x` and `rotation.y` each frame. So the w20 flip roll piled up in `rotation.z`, and the hero stayed lying on the floor after landing (20). Reset `rotation.z = 0` every frame (now done), and test the hero's on-screen angle in numbers: the up axis in camera space must stay at 0° during the flip.
- **Step-by-step sim is not real play.** Always also test with the real rAF loop (`tools/ninja-body-check.js`).

## Required verification before push

1. Close-up renders (camera about 2–4 m away, from the side and from behind) of every state you touched. Look at them and compare against a real human.
2. Run `node tools/ninja-body-check.js` (with the server started via `python3 -m http.server 8080` from the repo root). All checks must show ✅. Also run `node tools/ninja-swallow-check.js` and `node tools/ninja-time-check.js` (see the game-speed-time skill): the game clock must equal real time at 20, 60 and 120 Hz.
3. Run the 13-world fuzz with the real hero picked: no NaN and no page errors.
4. **Phone controller = the same buttons as direct play (70.1).** Run `node tools/ninja-pad-check.js` (server on 8080). It must end with ✅. Any new touch button needs:
   - a `data-btn` attribute in index.html;
   - its key in `PAD_KEYS` in tv.js;
   - an emoji in `PAD_EMO` in main.js.

   The controller layout is read from the real buttons (`padLayout` in main.js), never a hand-written list. Any new game or store product must expose `window.__castLayout` the same way.
5. Update the records: ROADMAP.md, roadmap-all-games.html, the PDF, config.js news and version, and before/after images in docs/img/fixes.
