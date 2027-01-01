---
name: game-views
description: Required FIRST step for every new game, world or app in this project, before any design or code. The owner's standing rule is that everything new is made from three views at once - contemplation (roam and rest in the place without playing), virtual reality (phone headset), and the gamepad. Use when planning, designing, building or releasing a new game or world, when adding a big mode to an old one, and when the owner asks what a game is still missing.
---

# The three views: every new thing is made for all of them from day one

The owner's rule (1 Jan 2027): «خل كل شيء لو لعبه جديده مثلا من ثلاث مناظير: التامل ونقدر نتامل في اللعبه ونروح وكذا من دون لعبه، والمنظور الثاني الفي ار والواقع الافتراضي، والمنظور الثالث يده التحكم».

A view is not a feature added at the end. Fill the card below **before the first line of code**, show it to the owner in simple Arabic, and keep it in the game's records.

## The card

| View | The question it answers | Must be true on release |
| --- | --- | --- |
| 🌿 **Contemplation** (تأمّل) | Is this place worth being in when nothing is asked of me? | The whole place can be visited with no enemies, timer, goals or losing |
| 🥽 **Virtual reality** | What does it feel like to stand inside it? | Playable **and** contemplable in the phone headset |
| 🎮 **Gamepad** | Can I do everything with my thumbs? | No screen needs a finger (`gamepad-first`) |

The views multiply: contemplation must work with the pad and in the headset too. That is the owner's favourite place to be: sitting inside a beautiful world, controller in hand, nothing to do.

## 🌿 Contemplation: what it means exactly

- **A real choice, not a hidden one.** The start screen offers «العب» and «تأمّل» side by side. The pause menu switches between them in the same spot, both ways, with nothing lost.
- **Gone:** enemies, damage, hunger, timers, goals, counters, tips, pop-ups, and the HUD (after 4 s it fades out; any button brings back one short row).
- **Falling or going out of bounds** is a soft fade back to the last calm spot, never a loss.
- **Still there:** walking, flying, swimming, driving, animals, wind, water, weather, the day passing.
- **Things to do with nothing to win:** sit, lie down, look at the sky, pick the time of day and weather, take a photo, listen.
- **Places to rest:** at least three spots per area, each composed like a picture (something near, something far, something moving). Walking to one offers «اجلس».
- **Rest on its own:** no input for 25 s on a normal screen starts a slow camera drift between those spots; any press gives control back at once. **Never in the headset**: there the view only moves when the player moves it.
- **Sound carries it.** The music thins out and the place's own sounds lead (`game-audio-design`). A sleep timer (15 / 30 / 60 min) fades everything out.
- **It never touches progress.** No gems, stars or records are earned or lost, and it does not open locked worlds or spoil an ending the player has not reached.
- Build it as a **switch the world reads** (`calm: true`), not a second copy of the world. Enemies are never created, instead of being hidden.

## 🥽 Virtual reality

Read `phone-vr-controls` (and `webxr-vr` for real headsets). Decide on the card: seated or standing, where the player's eyes are, what moves them, what is at arm's length. Under 400 draw calls **for both eyes**. If a game truly cannot be inside a headset (flat cards), it is shown on a large screen inside a calm place.

## 🎮 Gamepad

Read `gamepad-first`. Write the button table on the card. Contemplation has its own small table: walk, look, sit, time of day, photo, leave.

## Other views to consider (suggested to the owner, not yet confirmed as rules)

Ask these on the card too, and write "no, because…" when one does not fit:

1. 👥 **With someone:** can a partner or friend be in the same place, playing or just sitting together?
2. 🐣 **The first minute:** does a child or a guest understand it without reading?
3. 📺 **From the sofa:** does it read from three metres and run on a weak TV (`tv-edition`)?
4. 🔊 **Eyes closed:** is it still beautiful from its sound alone?
5. 🫶 **Comfort:** large text, colours that do not carry meaning alone, a calm-motion setting, one-handed play, and stopping at any moment without losing anything.

## The check

- `tools/pad-check.js` holds a `VIEWS` table: one line per app for the three views. It fails when an app in `config.js` has no line, or when an app that is not in its `OLD` list has a view still marked `باقي`.
- For a new **world** inside «عالم العوالم», write the card in its `docs/ROADMAP.md` entry.
- Test contemplation by leaving it alone for two minutes and by walking off every edge: nothing may attack, count, nag or end.

## Lesson

- The photo mode of the calm valley could not be opened with the pad: it was made for touch before the rule existed, and the pad check only covered the main path. Every calm feature gets its own line in the pad table.
- Worked example: `apps/ninja-worlds/calm.js` (the mode), `calm-spots.js` (the rest spots), and the `calm` line in `tools/pad-check.js`. Lessons from building it:
  - **Park, don't reset.** Going from play to contemplation keeps the whole played level aside and puts it back exactly. Stop the simulation from the button press until the screen opens again, or a guard hits the player during the fade.
  - **A button must not change under the gaze.** When «sit» became «another place» in the same slot of the headset dock, the player was carried away while still looking at it. Keep each action in its slot.
  - **Leave it alone for 15 minutes too**, not only two: late timers (a volcano, a storm) and a world change in the middle of the camera drift show up only then.
  - Lying down in the headset: the eyes are at the pillow, not above the hips, or the body hides the sky. Companions and lights that hover over the head move to the side.
