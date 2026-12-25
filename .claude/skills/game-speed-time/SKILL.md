---
name: game-speed-time
description: Required checklist for anything that moves, counts down, or changes over time in apps/ninja-worlds (and other games here) — the frame loop in main.js, player/contestant/enemy speeds, timers, day/night, survival meters, toasts, tutorials. Use before editing such code and before every release. Born from the 11.6 "game runs 2–6× too fast" bug.
---

# Game speed and time: one game second = one real second

The game must run at the same real speed on every device: a 20 fps phone, a 60 Hz phone, a 120 Hz phone, and a TV.

## What went wrong (11.6), and how it was found

- **Symptom.** The player's screen recording: everything felt too fast. People ran too fast, the day ended in a minute or two, contestants were eliminated in seconds, and messages vanished before they could be read.
- **Cause.** In 10.5 a comment was added in the middle of the frame-loop line:
  ```js
  let dt = …; // comment… last = now; qTick(dt);
  ```
  As a result, `last = now` never ran, `now - last` kept growing, and the 0.1 s cap was hit every frame. Each frame therefore simulated 0.1 s, so speed = fps ÷ 10: ×2 on a 20 fps phone and ×6 at 60 fps.
  The same mistake had also swallowed `scarf.mesh.visible = …` (main.js) and `if (this.carry) dropItem()` (player.js).
- **Why the tests missed it.** `__G.sim()` steps with a fixed 1/60 s, so it never touches `frame()`. The run speed was then "tuned by eye" (10.6) while the game was already 6× fast. Eyes adapt; numbers don't.
- **How it was found.** Read the real frame loop line by line, then measured game-clock ÷ wall-clock in a real rAF loop at forced 20, 60 and 120 Hz. With the bug put back, the tool showed ×2.00 and ×6.00. With the fix, ×1.00 at all rates.

## Hard rules

1. **Everything that changes over time uses `dt` in seconds.**
   - Never add a constant per frame (`x += 0.04`, `t -= 1/60`).
   - Frame-rate-proof smoothing is `x += (target - x) * (1 - Math.pow(1 - k, dt * 60))`.
   - One-off rAF animations use `performance.now()`.
2. **Never put a `//` comment in the middle of a line that has more code after it.** Put the comment on its own line, or use `/* … */`. `tools/ninja-swallow-check.js` enforces this.
3. **Tune in metres and seconds, never by eye.** Use the reference values below. If something "looks fast", measure it first.
4. **Teaching text pauses the game.** Use `G.guide({ id, ico, title, lines, short })`.
   - It shows once per id, freezes the simulation and audio, and is closed with "فهمت" / A / Enter (from the pause menu it can be turned off or reset).
   - Event feedback uses `say()`, which is queued (at least 2.4 s each, at most 3 waiting) so a new message never erases an unread one.

## Reference values (real units)

| Thing | Value | Notes |
| --- | --- | --- |
| Game clock | ×1.00 of wall clock | Below 10 fps the 0.1 s cap slows the game on purpose instead of tunnelling. |
| Human walk | 1.3–1.5 m/s | |
| Jog / game run | 4–6 m/s | Hero run is `C.run 7.2 × spdMul 0.7 = 5.04 m/s`. |
| Sprint | 7–9 m/s | World-record peak ≈ 12.4 m/s; nothing human-sized goes above that. |
| Contestants | walk 1–2, run ≤ 5 m/s | Measured: max 5.0, average while moving 3.1. |
| Gravity | 28 m/s² | About 2.9× real; normal in action games for snappy jumps. Jump 10.4 gives about 1.9 m height and 0.74 s airtime. |
| Valley day cycle | 540 s | Day 300 + dusk 50 + dark 20 + night 130 + dawn 40. |
| Thirst / hunger | about 6 min / 11 min from full to empty while walking | |
| Sprint stamina | about 45 s of nonstop running | |
| Physics substep | `STEP` 1/120 (1/60 lite), fixed-step accumulator | |
| Volcano (valley, 11.7) | warning at 480 s, warn 100 s, erupt 80 s, cool 60 s | `VOLC` in volcano.js. Lava front about 3.2 m/s. Heat outside a shelter: 1 heart per `9/(1-prot)` s. Bomb telegraph ring 1.3 s. |
| Steep slope | `MAX_SLOPE` 1.3 (about 52°) | player.js blocks uphill and slides downhill; contestants treat a rise above look×1.3 as a wall. |
| Dune cars (w17, 64.0) | max 27 m/s (nitro 40), rivals 22–24.5 m/s × rubber band (−38%…+20%), off-track sand cap 17 m/s | `cars.js` duneDrive/duneGround/duneLand: slope pull 11 m/s², air gravity 24 m/s², takeoff when the ground drops faster than gravity. Jump at full speed ≈ 0.9 s / 24 m. 2 laps ≈ 85–90 s. |
| Flight (60.1, hub only, or cheat «طير») | `FLY` in player.js: 14 m/s, boost to 26 m/s after 1.6 s at full stick; up/down 7 m/s | Superhero speed on purpose (islands are 120–200 m away). Lands when touching ground while descending. |
| Wind race and air currents (60.3, sky-race.js) | Updraft 15–18 m/s up (also lifts you when not flying); wind river 16–18 m/s along its axis, added on top of flight speed | Medal times come from course length: gold = length ÷ 21 m/s, silver ÷ 16.5, bronze ÷ 12.5. Countdown 3 s; the race ends after 2.5 s on the ground or 150 s. The timer runs on `dt`, so pause freezes it. |
| Land under the clouds (60.4, sky-below.js) | Ground 150 m below the hub; hub `killY` is −320. Return updraft 20 m/s (about 8 s up to the hub). Fog ×7 inside the cloud band (−56 to −30 m) and ×0.75 below it, eased with `dt` | Falling off the hub now lands you on the ground; there is no fall damage. |
| Red planet (60.5, sky-planet.js) | Gravity ×0.38 on and near the planet (`level.gravK`, used in `player.phys`): a 10.4 m/s jump reaches about 5 m. Wind bridge 24 m/s; dust devils lift you at 9 m/s and swirl you at 6 m/s. A meteor falls every 22–40 s and takes 2.2 s to land; its stone glows for 40 s | Only `phys` reads gravity, so flight is unchanged. |
| Creatures (60.6, sky-creatures.js) | Riding the wind bird multiplies flight speed by 1.6 (`level.flyMul`), up to about 42 m/s. The bird flies home at 20 m/s. Giant turtle 0.85 m/s (17 m circle, 0.05 rad/s); sky whale 7 m/s (330 m circle); jellyfish bounce 17 m/s; fluffballs hop at 0.8 m/s and flee at 4.5 m/s | Turtle and whale backs are moving platforms (`b.path` in kit.js), and the player is carried by `ground.delta`. |
| Wingsuit + rope (60.7, player.js GLIDE/ROPE, sky-gear.js) | Glide starts when jump is held while falling faster than 11 m/s. Base 16 m/s, up to 36 m/s in a dive, 3 m/s sink when level, 9 m/s in a dive. Rope reaches hooks within 42 m, reels in at 14 m/s down to 8 m, pump 7 m/s², ends after 14 s | Glide and rope both scale with dt. Releasing the rope keeps the swing velocity. |
| Player-world islands (60.8, sky-mine.js) | The golden wind stream from the hub to the workshop pushes at up to 18 m/s (strongest at the centre of a 3.4 m radius) | Each player world becomes an island; its portal loads the world through the same path as `?w=`. |
| Hood cars and lights (61, hood.js `LIGHT`) | Cars 7 m/s; they brake to stop at the line 5.2 m before the crossing on yellow/walk, and about 1.5 m short of the player (honking under 5 m). Light cycle: cars 9 s, yellow 2 s, walk 8 s. Rain falls at 24 m/s, and the wet level fades in and out with `1 - 0.4^dt` | All of it advances only in `L.anim`, so pause stops it. |
| Hub sky day (60.9, sky-beauty.js `SKYDAY`) | 380 s total: day 200 + dusk 45 + night 100 + dawn 35. Shooting stars every 5–11 s (1.1 s each); birds circle at 0.03–0.07 rad/s | The clock advances only in `simulate`, so pause stops it. The dial jumps to the next phase. |
| Sprint button and riding (61.5, main.js `sprintTick`, player.js `max`, animals.js `RIDE`) | Sprint ×1.5 on the ground = 7.5 m/s (×1.08 in the air); it turns off after 0.7 s without stick input. Riding: deer ×1.45, stag ×1.6 of the run (≈7.3 / 8.1 m/s); sprint while riding ×1.7 (≈12.4 / 13.7 m/s, real deer gallop 13–18) | Mounting needs a calm animal within 3.2 m: in the land below a walk (threat under 1.3) is calm, in the valley only crawling (under 0.5) |
| Auto quality (61.6, main.js `titleBench`, `ultraTick`) | Title screen: every 0.6 s, after 2.4 s and 1.8 s since the last change; two low readings (under 42 fps) drop one level (two if under 22), done at 50 fps or 14 readings. Mid-play: heavy changes (shadows) wait for the next world unless fps stays under 35 for 6 s, then applied once with a toast. Dynamic resolution floor 0.6 px. Sky cube refreshes one face per 0.5 s | The chosen level is saved in `nw_qstart` |
| Ship 3.0 (70, ship3.js) | Mast lift: `move` y, speed 0.35 rad/s = 18 s per up-and-down, 2.8 → 16 m. Catwalk wave pull 3.4 m/s outward (scaled by wave strength, cancelled by hugging the hull). Rescue ship approach 70 s (smoothstep). Lightning bolt on 85% of storm flashes; funnel smoke and rain splashes advance with dt | Everything runs in `L.anim`, so pause stops it. The pull moves `P.x` directly because ground steering cancels added velocity. |
| VR (vr.js, WebXR) | Under a session the XR loop calls `frame(now, xrFrame)` and the rAF chain is cancelled (`rafId`); callbacks without an XRFrame are ignored, so there is never a second loop. Third-person view: 3.5 m behind (2–9 m on right stick Y), eye at distance × 0.75 above the hero's ground, follows with `ease(0.1)` after a 0.6 m dead zone, height eased and capped at 6 m/s (snap if > 12 m). Snap turn 30° with 0.25 s cooldown; menu stick repeat 0.26 s | Verified with a fake XR runtime: clock ×1.00 under the XR loop and after exit; hero 4.9 m/s with the left stick |
| Dragon throne (w18, dragons.js `DRAGON`) | Guardian passes 15 m/s (17 in phase 3), circles at 13 m/s. Fire line: red strip telegraph 1.3 s (1.8 s with assist) before any fire, burns 1.6 m to each side. Fire rain rings 1.4 s. On the ground 9 s (12 with assist). Wind gusts: 1.2 s warning, then 1.6 s push at 4.2 m/s. Wyverns patrol 1.5–1.8 m/s, wind up 1.2 s before a swoop (`def.windup`). Sinking pillars 0.9 m/s down, 0.6 m/s back up. Crumbling planks: 0.75 s standing, back after 3.4 s (kit.js). | Measured in the real frame loop at 20/60/120 Hz: telegraph 1.30 s each time, pass speed 14.7–15.1 m/s. |
| Clock city rewind (w19, rewind.js + clocks.js) | History 4 s sampled every 1/30 s of game time (not frames); rewind plays it back at ×2 (hold 2 s = 4 s back) and world time `wt` runs back at the same rate. Meter: full = 4 s of history, refills in 5 s after a 0.6 s pause. Echo of the past: solid while rewinding + 4 s after (last 1.2 s blinks and ticks faster; +3 s after 3 respawns). Ride pendulums: 12 m, ±0.55 rad, ω 0.85/0.9 (≈7 s period, seat max ≈5.6 m/s, level seat). Bump pendulums: 8 m, ±0.9 rad, ω 1.25 (push back 5.2 m/s + up 6.2, no damage, 0.9 s cooldown). Walk-on gears 0.5–0.6 rad/s; elevator 3→9.5 m, ω 0.9; loop platforms 2.1 m/s and ω 0.55; minute hand 0.35 rad/s (≈18 s per turn). Falling bridge: loose plank → 0.22 s → planks drop 0.07 s apart outward; resets 9 s later or on respawn. Time-loop hands: sweep 11.3 s, snap back 0.7 s. Finale 5.6 s of game time (no setTimeout). Speed star: finish under 360 s of game time. | `R.update(dt)` returns the signed world dt; everything in w19 moves from `R.wt`. |
| Orbit heart threads (w22, wasl.js + heart.js) | «اوصل» thread shoots in 0.35 s, needs an anchor within 2.4 m (|dy| < 1.3), at most 26 m long, 1.25 m wide, collision tiles every 0.5 m; max 4 live threads; any cut warns ≥ 1.2 s (flicker violet), stays solid 0.2 s more, fades 0.45 s. Heart pulse (zone 2) every 11 s with a 1.6 s warning; «الغائب» wave every 9.5 → 7.4 s (−0.7 s per shard placed), 1.5 s raise, ring at 12 m/s; assist after 3 falls: +3 s period, +0.5 s warning, 9 m/s. Clock plate moves in y, amp 2.2 m, period 10 s. Gaps ≥ 8.5 m so jump + air dash (≈ 7 m) can't skip a thread. Finale: orbit 4.2 s, hand reach 2.2 s, dissolve 2.2 s, end at 6.2 s. |
| Glowing-shadow forest (w21, lumi.js + glowwood.js) | لمعة flies 1.1 m ahead in 0.4 s, light grows 0.5 s, shrinks 0.3 s; light radius 10 m (×1.2 with assist). A shadow strip runs from behind the caster (D + r/2) to the light edge, at most 16 m, widening ×1.8; collision tiles every 0.5 m, rebuilt at most every 0.05 s. Sleep flower: open 4 s → trembles 1.2 s (telegraph + sound) → closed 1.5 s (cycle 6.7 s). Night wisps rise 1.2 s from a crack, drift 1.4 m/s (0.9 with assist), each eating raises dim 0.22/s (light radius × (1 − 0.55·dim)), dim recovers 0.18/s; touch within 1.3 m or attack within 2.4 m pops one (−0.35 dim). Spawn every 5.5 s (8 with assist), at most 2 in zone 2 and 3 in zone 3. |
| Dream market flip (w20, flip.js + dreams.js) | Scripted flip with physics frozen (`timeHold`): length 0.62 s + 0.05 s per metre of travel, clamped 0.75–1.35 s, swap at the halfway point; 0.45 s cooldown. The camera rolls 180° (ease in-out) and the hero rolls with it about its centre so it stays still on screen. The landing ring is re-planned at 10 Hz. |

## Required verification before push

1. Run `node tools/ninja-swallow-check.js`. It must print ✅. Run it for every game folder you touched.
2. Run `node tools/ninja-time-check.js` with the server started (`python3 -m http.server 8080` from the repo root). It must show:
   - clock ×1.00 at 20, 60 and 120 Hz;
   - hero run about 5 m/s and the same at every rate;
   - contestants ≤ 7.5 m/s.

   It turns off rendering during measurement, because CPU rendering in the emulator is too slow to be fair.
3. When adding a new speed or timer, add it to the table above, or to the tool if it is gameplay-critical.

## Lessons from 22 (headless tests)
- In the headless emulator a heavy frame can cap at 0.1 s, so the game clock runs slower than the wall clock. A test that waits a fixed `waitForTimeout` for a game-time sequence (a cine, a timer) can act too early. Wait for the state instead: `page.waitForFunction(() => __G.level.w22.fin === 1.5)`.
- A `setTimeout` inside the game runs on the wall clock; keep it for short UI delays only, and drive gameplay sequences with `dt`.

## Lessons from 11.7
- GLSL `smoothstep(a, b, x)` with a > b is undefined (some GPUs draw nothing). Write `1.-smoothstep(b, a, x)`.
- When patching code with a script, never insert a `//` comment on a line that continues with code; use `/* */`. Run `node tools/ninja-swallow-check.js`.
- Timing tools must turn guides off with `addInitScript` (guides pause the clock).
