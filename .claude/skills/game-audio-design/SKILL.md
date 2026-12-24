---
name: game-audio-design
description: Required guide for any sound, music, ambience, UI sound, voice or volume change in apps/ninja-worlds (and other games here). Use before editing the Sound class in fx.js (S, tone, noise, sting, amb, music, buses), adding sfx files, adding a new world's sound palette, or wiring sounds to menus. Covers soft premium UI sounds, per-system palettes, loudness, ducking, WebAudio synthesis vs samples, CC0 sources and autoplay rules.
---

# Game audio: soft, premium, never harsh

Sound is half of "feels expensive". Every action answers with a sound, and nothing ever startles, buzzes, honks or blares — a child at night with headphones and a family on a TV speaker should both be comfortable.

## How audio works here (fx.js `Sound`, `const sfx = new Sound()` in main.js)

- `init(extCtx, toStream)` creates the `AudioContext` **on the first user gesture**, then the graph: per-sound gain → `sfxBus` / `musBus` / `ambBus` / `voBus` → `master` → `DynamicsCompressor` → output (or a `MediaStreamDestination` for streaming). A generated convolver `verb` and a feedback `delay` are shared send effects.
- Volumes: `sfx.vol = { master, music, sfx, amb, voice }`, saved in `localStorage` `nw_vol`, `setVol(k, v)` / `applyVol()`, `toggle()` mutes. `holdAudio(true)` (main.js) suspends the context for guides/pause.
- Samples: `loadSamples()` fetches `sfx/<name>.ogg` from `SFX_FILES`, 6 at a time, priority-ranked; numbered files form random groups (`bell0..4` → `bell`). `S(name, vol, { rate, rv, verb, pan, delay, at, bus })` plays with ±6% pitch variation by default, distance attenuation and stereo pan from `sfx.ear` when `at` is a position. Every named action (`coin`, `jump`, `hit`, `portal`, `win`…) tries a sample first and falls back to synthesis (`tone`, `noise`).
- Synthesis: `tone(f0, f1, dur, type, vol, when, bus)`, `noise(dur, freq, q, vol, type, when, f1)`, procedural music `music(name)` / `mstep`, beds `amb(kind)` (sample beds + oscillators/LFOs).
- Credits: `sfx/CREDITS.txt` (Kenney + Net Forge CC0; `sfx/pro/` Oculus Audio Pack **CC BY 4.0 → attribution required**, also on the terms page). `tools/sound-check.js` verifies files + credits; `tools/sfx-pro-build.py` trims/normalises the pro pack.

## Hard rules

1. **No harsh sounds.** No raw `square`/`sawtooth` above ~1 kHz at full level, no buzzers, sirens, air horns, alarm beeps, screams, or loud car horns (existing `honk`/`horn`/`enemyAtk` saw tones: soften with a low-pass ≤ 2 kHz and short envelopes when you touch them). "Wrong"/"locked" is a soft low thud or a muted two-note down-step, never a buzzer.
2. **Envelopes always.** Every synthesized sound: attack ≥ 5 ms (no clicks), exponential release to 0.0001 (`exponentialRampToValueAtTime`), and `stop()` the source after release. Never start or stop a gain abruptly.
3. **Never auto-play loud.** Nothing plays before a user gesture (browsers block it anyway — never try to bypass). Title music fades in over ≥ 1.5 s at ≤ 0.6 of its normal level. New ambience fades in ≥ 0.8 s; world changes crossfade (0.6–1.2 s), never cut.
4. **Loudness consistency.** Normalise samples so short UI/hit sounds peak around −6 dBFS and long beds sit around −20 LUFS-ish; `sfx-pro-build.py` style (numpy RMS/peak) or measure in an `OfflineAudioContext` render. Target in-game mix: UI −24…−20 dB relative to full scale, footsteps quieter than hits, music under dialogue. When adding a sound, play it right after `coin`, `hit`, `click` and match by ear *and* by RMS number.
5. **Ducking.** Voice/narration (`voBus`, `speak`) ducks music by ~6 dB (`musBus.gain.setTargetAtTime(v*0.5, t, 0.08)`) and restores over ~0.4 s. Big stings (`win`, boss) duck ambience. Never let music and a sting clash at full level.
6. **Variation, not repetition.** Repeated sounds (steps, coins, hits, UI ticks) use a group of 3–5 samples and/or `rv` pitch variation; rate-limit (e.g. UI tick ≥ 50 ms apart, `voice` already 900 ms). No identical machine-gun repeats.
7. **Spatial when it is in the world, flat when it is UI.** World sounds pass `at` (position) so they pan/attenuate; UI sounds never do.
8. **Respect the player.** Every new sound goes to the right bus so the volume sheet controls it; mute (`toggle`) silences everything including `speechSynthesis`; pause/guide (`holdAudio`) freezes it; nothing keeps playing after leaving a world (`ambStop`, `stopMusic`).
9. **Licences.** Only original synthesis, CC0, or CC BY with credit written in `sfx/CREDITS.txt` and the terms page. Good CC0 sources: Kenney audio packs, Sonniss GDC bundles (royalty-free, check terms), freesound.org filtered to CC0, OpenGameArt filtered to CC0. Never ripped game/film/anime sounds or music, never "sound-alike" of a famous theme.
10. **Small files.** OGG Vorbis, mono for short sounds, 48–96 kbps; loops trimmed with a crossfaded seam (no click at the loop point). Add the name to `SFX_FILES` and the priority list if it is needed early.

## Palettes (one identity per system)

| System | Character | Building blocks |
| --- | --- | --- |
| Menus / UI | glass and wood, soft, short (30–150 ms) | sine/triangle blips 600–1600 Hz with fast decay, soft clicks (`metal_click` at low volume), light verb 0.1 |
| Pickups / rewards | bright, rising, musical | major-triad arpeggios (`[0,4,7,12]` already used), bells, sparkle noise ≥ 4 kHz very quiet |
| Combat | punchy but rounded | low thump + short noise burst, `punch_*`, `swish`; no metal screech |
| Danger / telegraph | rising tension, not alarm | filtered noise swell + low drone 1.2 s before the hit (matches the ≥ 1.2 s telegraph rule in `game-design-story`) |
| Each world | its own bed + 1 signature motif | e.g. dunes: wind + low drone; sky hub: airy pads, birds; ship: waves, creaks. Reuse `amb(kind)` and add a `BEDS` entry rather than new code paths |
| Social / calm spaces | warm, intimate, very low | room tone, soft music, no stingers |

Write the palette into the world's file header comment when you create a world, and keep the same UI sounds across all worlds.

## UI sound map (use the same everywhere)

focus move → tiny tick · select/confirm → soft two-note up · back/close → soft one-note down · tab switch → light whoosh · toggle on/off → up/down pair · purchase/unlock → reward arpeggio · locked/invalid → muted thud · notification `say()` → gentle chime (rate-limited). Add them as named methods on `Sound` (e.g. `uiMove`, `uiOk`, `uiBack`) so menus call names, not raw tones.

## Before push

- [ ] Listened at low and high master volume, on headphones and a phone speaker (or honestly say it was not possible here).
- [ ] No sound before the first tap; music/ambience fade in; world change crossfades.
- [ ] New sounds on the right bus; mute, volume sheet and pause all control them.
- [ ] Credits updated for any external file; `node tools/sound-check.js` ✅ (server on 8080, or copy and change the port).
- [ ] `node tools/ninja-swallow-check.js apps/ninja-worlds` ✅.
