---
name: real-places
description: Required guide for building or changing any realistic 3D place in this project (the villa, the beach, the sea road, the islands of «سماء مدار», or a new one) so it looks like a photo and still runs inside a phone headset. Covers the offline light pipeline (Blender Cycles to lightmaps and light probes), the real sea and sky, moon, mirrors, cloth, adding a new place to روقان and to the headset door, budgets and the checks. Use before touching apps/shared/villa, apps/shared/sea.js, apps/shared/place.js, apps/shared/isles, apps/saeq-albatal/sky.js or tools/villa.
---

# Real places: film light, phone budget

The owner's bar: «كل شيء يجب ان يكون نفس الواقع». The whole trick is one sentence: **the light is calculated before the player arrives.** A computer spends an hour tracing real light; the phone only shows the result.

## The map

| Part | File |
| --- | --- |
| Places (villa, beach, road, headset hall): load, light per time of day, glass, water, fire, car | `apps/shared/villa/villa.js` (`SITES`, `LOOKS`, `ZBS`, class `Villa`) |
| A page around a place: camera, walking, spots, cards, time, contemplation, headset, gamepad, sound | `apps/shared/place.js` (class `Place`) |
| The sea (spectrum waves, foam, shore mode, map mode) and the sky dome with the real moon | `apps/shared/sea.js` |
| The living sky: sun, moon, planets, 11k stars, Milky Way, colours per sun height, and «look to learn» | `apps/shared/heavens/heavens.js`, `learn.js` |
| Light that follows the sun (mixes seven baked parts on the phone) | `apps/shared/villa/live.js` |
| Islands for the flight | `apps/shared/isles/`, `apps/saeq-albatal/sky.js` |
| روقان's pages for the places | `rawqan/villa.html?at=villa / shore / drive / ship`, `rawqan/villa.js` |
| The headset hall and travelling between places | `apps/shared/vr-shell.js` (`APPS`, `PLACES`) |
| Offline tools (Blender as a Python module, headless) | `tools/villa/` (`bake-all.sh` runs everything) |

Coordinates: x right, y up, z towards the back, the sea at −z (on the road the sea is at +x). One unit = one metre.

## How the light is made

1. `build.py` / `beach.py` / `drive.py` / `hub.py` build the place. Furniture, textures and skies are CC0; the rest is our own geometry.
2. `bake.py prep` unwraps a second UV set. Group meshes by **zone** (one lightmap per zone) and give floors and walls most of the texture.
3. For each time (`sunset`, `night`, `day`): `bake.py bake` writes the lightmaps, `vert` the light per vertex for leaves and far things, `probe` the light in the air (SH probes, so people and moving things match the room).
4. `export.py` writes webp files (cube root, range 4), a small reflection panorama per zone (`rf-*`) and `*-sh.json`. `pack.mjs` writes one meshopt `.bin`.
5. In the browser one shader (`FS` in `villa.js`) reads: albedo × lightmap + reflection × fresnel. **No real-time light and no shadow map** for the place itself.

### Living light (any minute of the day)

- `basis.py` bakes seven parts instead of three pictures: horizon glow `gl`, rest of the sky `sk`, the sun at 1°, 4°, 14° and 40° (`u1 u4 u14 u40`), and lamps `lp`. `basis_out.py tex` and `basis-vb.mjs` export them (`<site>-b-*`).
- `live.js` mixes them: L = Σ colour(now) × part. It redraws the small lightmap in strips, one per frame, so the phone never feels it.
- The colours come from `heavens.js`. At speed 1 it follows the **wall clock**, so 15 minutes are 15 minutes even if the phone slept.
- Baking a new place only needs the parts: `SITE=<id> derive.py make` makes the day, sunset and night pictures from them (the fallback for weak devices).
- Textures and `.bin` files share one quantisation box. After `export.py geo` always redo the vertex part (`basis-vb.mjs`) and bump the version in `FV` (`villa.js`).

### A place that moves (the ship)

- On board, **the ship stays still and the sea and the sky tilt** (`uTl`, `uTi`), so walking, spots and reflections need no change. From the outside spot the ship tilts instead.
- Walking on several decks: a height map (`shipmap.py` → class `Deck`): `at` = height, `slide` = along the rails, `hit` = where the gaze lands, `open` = is the sky free of sails there. Steps are climbed slowly (≤ 1.15 m/s) so stairs never jump in the headset.
- Tilt is always optional, and nearly off while the player learns the sky.

Run long bakes in the background, one time of day after the other, and pause them (`kill -STOP` / `-CONT` on the process you started) while a browser test runs.

## Rules learned the hard way

- **Long thin parts need cuts before vertex light.** A mast made of 15 m triangles only has light where its ends sit inside other wood, so it turned black. `mastcut.py` cuts every half metre first.
- **Lamp light is stored in two pictures:** brightness (`b-lp-*`, grey) and a small lossless colour (`b-lk-*`). One 8-bit colour picture made pink and green stains on dark walls at night, and higher webp quality did not help.
- **Lanterns:** raise a weak lamp part with `derive.py gain lp <k>`, then compress it softly (`v / (1 + max / .9)`), or the wood beside the lantern burns white.
- **If water looks missing, check the side the plane faces** before its shader: the pool was culled from above for two releases.
- **`open(p, d)` answers "is the sky free here?"** for every place (roof, slats, glass, sails). The sky guide only names what the eye can really see. Draw it as green and red dots over a real picture to check it.
- **Test every site after changing a shared signature.** `push(pos, x0, z0)` for the ship broke walking in the villa, and only `pad-check villa` saw it.
- **One sun.** The sun in the sky picture, the sun of the bake and the glitter on the water use the same direction (`az` in `SITES`). Cut the sun's own energy out of the sky picture before using it as fill, or the place looks overcast.
- **Night is moon light, not grey.** The moon is analytic (`uMoon`): a sharp disc, its halo in the sky, a silver path on the water. Keep a few warm lamps in the picture for the eye to rest on.
- **The sea never touches land as a plain plane.** On a beach use `shore` mode (waves that break and run up the sand); near a wall keep the level well under it. Look at the line between sea and sky from low and high cameras.
- **Textures of one material family only on far hills.** One stray square with another material shows from a kilometre away.
- **Normal maps, not derivative bump**, on rocks: `dFdx` bump turns to blocks when magnified.
- **Mirrors** (`MIR_F`, `rear()`): one small extra camera behind the seats, 20 pictures a second, drawn before the scene and never inside it (switching targets in the middle of a frame is slow on phone chips). Each mirror picks the direction it really reflects.
- **Cloth over bodies:** capsules on the bones, a height grid limited in slope, smoothing, then a depth bias of a few centimetres in the vertex shader so the body never pokes through. Darken the folds with vertex colours.
- **Nothing floats.** Every lamp, cushion and rock rests on something. Walk the whole place at 1.2 m and 1.7 m eye height before baking.
- **Ceilings at 3 m or more** and one long view in every room. A small ceiling feels like a cage in the headset.
- **Extra light for people:** if a warm lamp exists only in the lightmap, add it to `warm` in `SITES` too, or faces look dark beside a bright bed or table.

## Adding a new place

1. Fill the three-view card (`game-views`): contemplation, headset, gamepad.
2. Add `SITES[<id>]` (files, level of the sea, zones, solids, bounds, exposure per time), its `LOOKS` if the light is new, and the offline script.
3. Add it to `rawqan/villa.js` (the `at` list at the top: title, spots, cards) and to `PLACES` in `apps/shared/vr-shell.js`, with a door picture `vr/d-<id>.webp` (768 × 1024).
4. Add the page to `PAGES` and `VIEWS` in `tools/pad-check.js`.
5. Any spot where the player lands needs: a beautiful first view, a seat, sound for the place, and a way back.

## Budget

| | One eye / phone | Both eyes in the headset |
| --- | --- | --- |
| Draw calls | ≤ 120 | ≤ 300 |
| Triangles | ≤ 350 k | ≤ 600 k |
| Files for one time of day | ≤ 3 MB | same |
| Lightmap | ≤ 2048, webp | same |

Load the nearest time of day first and the others only when asked. Free the old textures when the time changes.

## Checks before pushing

- [ ] Pictures at day, sunset and night, portrait (412 × 915) and landscape, opened and compared with a real photo of the same kind of place. `threejs-visual-validation` has `measure.py` for numbers, including the stripe check for the sea horizon.
- [ ] `renderer.info` under the budget from the worst spot; no page errors; no horizontal overflow.
- [ ] The same place inside the headset view: text readable, doors reachable, view steady.
- [ ] `node tools/pad-check.js villa shore drive ship vrhub sky`
- [ ] Say plainly what was not tried on a real phone or headset.
