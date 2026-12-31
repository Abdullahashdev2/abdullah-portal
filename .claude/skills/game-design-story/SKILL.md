---
name: game-design-story
description: Required guide for designing or changing worlds, quests, bosses, monsters, creatures, dragons, story beats, dialogue, NPC text, difficulty, rewards or progression in apps/ninja-worlds. Use before adding a world to worlds.js WORLDS, writing say()/guide() lines, designing an enemy attack, or tuning difficulty — keeps the lore consistent with docs/ninja-worlds/STORY.md, the challenge fair, the tone all-ages, and the IP original.
---

# Game design and story: one world of worlds, fair for everyone

«عالم العوالم» is one connected universe: every world, monster and reward is part of one story the player can feel, even if they never read a word. Players of every age (children to adults) should find it beautiful, fair and worth coming back to when they need comfort.

## The lore bible

- The single source of truth is **`docs/ninja-worlds/STORY.md`** (the story bible). Read it before writing any world, character, item name or line of dialogue. If it does not exist yet, create it with the sections below before adding lore anywhere else.
- Every new world/creature/item gets an entry there **in the same commit**: name (Arabic + short Latin id), where it lives, what it wants, how it connects to the central thread, the one feeling it should give, and its first-seen version.
- Suggested sections: Premise (one paragraph) · The central thread (what connects all worlds: e.g. the gems/«الجواهر» collected in each world — `SAVE.shards`) · Places (one entry per `WORLDS` id: `hub` = ساحة البوابات, w1…w17, dojo, vtrain, vexplore…) · Characters & creatures · Factions · Items & powers · Rules of the world (what magic/tech can and cannot do) · Tone & words we use / avoid · Timeline of releases · Open questions.
- **Consistency rules:** a name is spelled one way everywhere (UI, `say()`, `guide()`, ROADMAP). A power works the same in every world unless the bible says why. No contradiction with an existing entry without updating the bible and saying so in the commit.
- **Story is told by the world first:** environment, music motif, a creature's behaviour, a short line from an NPC. Text is short (≤ 2 lines per `say()`, ≤ 4 lines per `G.guide` card), simple Gulf Arabic, and never blocks play for more than one card.

## World design checklist

0. **Fill the three-view card first** (`game-views`): contemplation, virtual reality, gamepad.

1. **One fantasy, one verb.** Each world has a one-line fantasy ("glide between floating islands") and a main verb it teaches or twists (climb, glide, sneak, race, dive). New worlds must add a new verb or a new twist, not just a new skin.
2. **Hub connection:** a portal in the hub (see how `dunes.js`/w17 was added: `git show dbc3219 --stat`), a reason in the story to go there, and something to bring back (gem, item, ally, map piece).
3. **Teach → test → twist → master:** introduce a mechanic safely (no fail state), test it with low stakes, twist it once, then a finale that combines it with something known.
4. **Landmarks and readability:** a tall landmark visible from the spawn, a clear goal direction, light/colour guiding the path. A lost player is a bored player.
5. **Secrets for explorers** (optional, rewarding, never required for the ending) and a calm corner for players who just want to be there.
6. **Performance and comfort** come with the design: follow `threejs-graphics-perf`, `game-speed-time` (real units), `game-audio-design` (world palette), `game-ui-motion`.

## Monsters, bosses and difficulty

- **Telegraph everything that hurts:** a readable wind-up of **≥ 1.2 s** (colour/glow + sound swell + pose) before damage; ground-area attacks show their area (ring/decal) for the whole wind-up (the volcano bomb ring is 1.3 s — that's the standard). Off-screen attacks get an audio + edge-of-screen cue.
- **Fair hit-boxes:** damage boxes slightly smaller than the visual; player's hurt box slightly smaller than the body; invulnerability ≥ 1 s after a hit.
- **Patterns, not randomness:** a boss has 2–4 learnable attacks, a rhythm, and openings after big moves. Phase changes are announced (pause in attacks, visual change). Never two unavoidable attacks at once.
- **Difficulty curve:** within a world, rise in steps with rests (saw-tooth); across worlds, later worlds combine mechanics rather than just adding HP/damage. Checkpoints before every hard part (`level.setCP`) and no long walk-backs after failing.
- **Assist without shame:** after 3 failures at the same spot, offer help (slower enemies, more hearts, show the path) — opt-in, never mocking. Keep an optional "hard" twist (time trial, no-hit medal) for experts instead of making the main path harder.
- **Readable creature design:** a strong silhouette, a clear colour language (friendly = warm/soft, dangerous = sharp/contrast), and a "tell" body part that lights up before attacking. Dragons and big monsters: majestic, not gory.
- Tune with numbers (seconds, metres, hits) and write new values into the `game-speed-time` table.
- **A bridge tied to a moving platform** (thread, shadow, rope) should not swing sideways: a sideways move turns the bridge around its fixed end, and a player walking straight drifts up to a metre off it (w22 measured). Move such platforms up/down or along the bridge, so the bridge only tilts or stretches.
- **Gap sizes:** jump ≈ 3.7 m, jump + air dash ≈ 7 m. When a gap must be crossed with the world's ability, make it ≥ 8.5 m.

## All-ages tone

- Exciting, warm, brave, a bit funny; scary moments are "thrilling", never horror. No blood, gore, torture, realistic weapons aimed at people, cruelty to animals, or humiliation. Defeated enemies sleep, faint, flee or turn into light.
- No real-world religion, politics, nationalities or real people as villains. Respect local culture; Arabic text is natural Gulf Arabic, short and kind.
- No dark patterns: no pay-to-win, no loot boxes, no fake timers or guilt messages, no manipulation of children. Rewards come from play. Social features (partners, calls, shared rooms) follow `game-security` (consent, block, leave).

## Original IP (take the idea, not the character)

- Never recreate existing games, films, anime or their characters, names, logos, music, maps or signature moves — no "sound-alike", "look-alike" or "inspired by X" naming. Take the **idea** (a gliding world, a dragon guardian, a race), then make our own design, name and story.
- Test: could a stranger name the original franchise from our screenshot, name or tune? If yes, change it.
- No brand names in worlds/UI. External art/audio only if CC0 (or CC BY with credit in `terms.html` and the CREDITS files).

## Before push

- [ ] `docs/ninja-worlds/STORY.md` updated for every new/changed world, creature, item or name.
- [ ] Every damaging attack has a ≥ 1.2 s telegraph; checkpoints before hard parts; assist offered after repeated failure.
- [ ] Text short, simple Arabic, consistent names; tone check passed.
- [ ] Originality test passed; licences for any external asset recorded.
- [ ] ROADMAP.md / roadmap updated as the project's release rules require (see `game-body-qa`).
