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

## Two bodies touching (hugs, carrying, holding, lying side by side)

When two characters touch, "close enough" is not enough: a hand that sinks into a back, or two chests that overlap, is the first thing a player notices.

1. **Measure before tuning.** Skin every visible vertex in the current pose (`mesh.getVertexPosition` + `matrixWorld`), compute vertex normals from the skinned triangles, and count the vertices of body A that lie behind the nearest surface of body B (`(p - q) · n_q < 0`). Report the count deeper than 5 mm, the maximum depth, and the worst bone pairs, for every moment you touched. Keep the numbers before and after.
2. **Know the real surface.** Build a per-bone "star capsule" once from the skin and clothes (bins along the bone × around it, outer radius per bin, empty bins filled from neighbours), stored in the bone's rigid frame (position + rotation, no scale), so it follows the pose. Leave hair out: it is soft and makes the head look twice its size. Query it with smooth (bilinear) lookups, or the contact jitters.
3. **Hands land on the surface, not on a guess.** A hand target is a point on the partner's surface plus half the hand's thickness (about 1.3 cm), never an offset from a bone centre. Turn the palm to face the surface (limit the twist to about 70°) and relax the finger curl a little while touching. Restore any bone you edit outside the animation clip at the start of the next frame, or the edits pile up.
4. **Elbows go around, not through.** After two-bone IK, rotate the upper arm around the shoulder-to-hand line (the hand stays put) and pick the angle where the arm samples (mid upper arm, elbow, three forearm points, each with the limb's own radius) are least inside the partner and not deep in your own torso. Penalise raising the elbow above the shoulder and jumping far from last frame's angle, then smooth the chosen angle.
5. **Torsos stop where they meet.** Measure how deep your torso surface (the side facing the partner) is inside the partner, and move your pelvis by half of it each frame; the partner does the same with the other half, so both clients agree. Allow a small pull toward each other in a standing hug so chests actually meet; when lying down, allow almost no pull and only a small lift.
6. **Short people reach up, tall people reach down.** The shorter partner's hands go to the upper back, the taller partner's go to the middle or lower back, so the arms never cross through each other.
7. **Look at it.** Side, three-quarter front and three-quarter back close-ups of every touching moment, both partners, at least two body types and outfits, before you ship.
8. **Fingers follow the surface.** A wrist on the surface is not a hand on the surface: straight fingers on a round back stick out 4–6 cm into the air, and a player sees "hands floating behind her". After the palm faces the surface, bend each finger (not the thumb) towards the palm side until its tip touches: knuckle first, then the middle joint, then the tip, each with a limit (about 0.8 / 0.7 / 0.4 rad) so it never becomes a claw. Measure the fingertip gap: ≤ 1.5 cm. Restore the fingers next frame like every other procedural edit.
9. **Test every pair, not just the one you built it with.** Two people of the same height, a short and a tall one, man and woman, two women: each pair finds different bugs (same height flips who reaches up and who reaches down; a lying partner who sits up moves her body away from fixed hand targets — snap hand targets to the surface within ~16 cm, not 7).

## Skinning traps

- **Two skeleton slots can point at the same bone.** When a mesh from one file is bound to another file's skeleton, bones that don't exist are mapped to a fallback (usually the head). Then `skeleton.bones.indexOf(headBone)` can return the fallback slot, whose inverse bind matrix belongs to a different bone, and every point you convert into "head space" is wrong (a mouth point landed 63 cm above the head, and every head aim that used it went wrong). Compute such points from the skin itself: the world position of the vertices from the bones that really weight them (`Σ w · bone.matrixWorld · boneInverse · bindMatrix · v`), then into the bone's space with its world matrix inverse. Check the result's length against a sensible size (a mouth is ~10 cm from the head joint).
- **Hiding a stand-in character once is not enough.** If a realistic body hides the old stand-in's meshes by layers at creation, any mesh the stand-in rebuilds later (a new hair piece after a look change) appears again (a big black blob over the head). Hide again after every rebuild, and test "change look, same person" not only "change person".
- See also the vendored `animation-systems`, `rigging-animation` and `threejs-animation` skills (bind pose vs rest pose, bone scale, weight popping, order of `mixer.update` and bone edits).
