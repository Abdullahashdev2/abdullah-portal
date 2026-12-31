---
name: gamepad-first
description: Required guide for EVERY new game, world, page, menu or headset scene in this project, and for any change to buttons, focus or controls. The owner plays with a Bluetooth gamepad (Xbox layout) on an Android phone, on a TV and inside a phone headset, and asked that every new game be designed for it. Use before designing controls, adding a screen or a button, touching apps/shared/pad.js, tools/pad-check.js, or any code that reads navigator.getGamepads, and before every release.
---

# Gamepad first: every game is made for the pad in the owner's hands

The owner's request (Dec 2026): «شريتها … كل الالعاب لها واي لعبه جديده افكر في هذه اليد بالذات». So the pad is not an extra input. A new game is designed on it first, then touch, keyboard and TV remote are added. Nothing ships if one screen needs a finger.

The pad is one of three views every new game is made for: read `game-views` first.

## The pad

- Xbox layout, Bluetooth on the phone, dongle or cable elsewhere. Two analog sticks (Hall), two analog triggers, LB/RB, A B X Y, round d-pad, ⧉ (view), ☰ (menu), stick presses L3/R3, home, two back buttons that copy a face button, two rumble motors (strong + weak). No gyro.
- Never print a brand name in the interface: say «يدك» or «يد التحكم», and draw buttons with `Pad.glyph('A')`.
- Chrome on Android facts (they broke other games, keep them in mind):
  - Unknown pads arrive with `mapping === ''` but standard order. Never reject on `mapping`.
  - The list can hold ghost devices (a fingerprint sensor) in slot 0. Never take `getGamepads()[0]`; use `Pad`.
  - A pad appears only after its first press. **B leaves the page if the page does not use the Gamepad API**, so every page loads `apps/shared/pad.js`.
  - Triggers may stop below 1 (short-travel mode). Use `Pad.read().rt`, already normalised.
  - Vibration may be missing or behind a flag: `Pad.rumble()` is always safe to call. Never make rumble the only signal.

## One engine, used by everything: `apps/shared/pad.js`

Load it as a classic script before the game code. Do not write a second pad reader.

| Need | Use |
| --- | --- |
| Sticks, triggers | `Pad.read(o)` once per frame into a reused object: `lx ly rx ry lt rt` |
| Held / pressed once | `Pad.down(i)` / `Pad.take(i)` (`take` survives a skipped frame for 250 ms) |
| Is the pad the active input | `Pad.using` (false after a touch or a key) |
| Feel | `Pad.rumble(strong, weak, ms)` |
| Menus | nothing: focus moves by itself between visible buttons. Tune with `window.PadUI = { off, scope, first, back, hot, skip, keys, title, leaving }` |
| A sheet on top | `const undo = Pad.layer({ scope: () => el, back: () => { close(); return true; } })`, then `undo()` |
| Shortcut on a page | `data-padkey="y"` on the button |
| Do not let a press leak | `Pad.quiet()`: every button reads as released until the player lets go |

## Fixed meanings (never change them between games)

| Button | Meaning |
| --- | --- |
| A | choose, jump, main action |
| B | one step back, dodge. Never leaves the game by surprise |
| X / Y | second action / interact |
| Left stick | move, always analog: a little push walks, a full push runs |
| Right stick | look, through `Pad.curve` and the owner's sensitivity and invert settings |
| RT / LT | the strong action or gas / aim or brake |
| LB / RB | previous / next (tab, camera, item) |
| d-pad | menus, quick slots |
| ☰ | pause or the page's own menu. The same button closes it |
| ⧉ short | picture of the pad with what each button does **here** (from `PadUI.keys()`) |
| ⧉ held 1 s | back to the portal (in the headset: recentre the view) |

## Design rules for a new game

1. **Write the button table first** (before the first line of game code) and return it from `PadUI.keys()`. If the game needs more than 10 rows, the controls are too heavy.
2. **Play the first minute with the thumbs only.** Start, learn, win, lose, retry, pause and leave, without touching the screen.
3. **Two states, never mixed:** playing (`PadUI.off()` returns true, the game reads the pad) or a menu (the engine moves the focus, the game reads nothing). The press that opens or closes a menu must not act on the other side.
4. **First press only wakes.** It shows the focus; it does not choose.
5. **Teach with glyphs.** Prompts show the pad's buttons while `Pad.using`, touch icons otherwise, and switch at once (`pad-using` event). Hide the touch buttons while the pad is in use.
6. **Analog means analog.** No 8-way snapping, dead zone from the engine, camera speed in rad/s × `dt`.
7. **Rumble has a vocabulary:** light tick for touch and landing (weak 0.2–0.4, 20–60 ms), medium for a hit given (90 ms), strong for a hit taken or a crash (150–220 ms), silence in calm places. Never constant.
8. **Text entry** needs an on-screen choice or presets. A pad cannot type.
9. **Pause when the pad disappears** during play (battery, distance) and say it kindly.
10. Works from 320×640 to a 1920×1080 TV, with the focus ring visible from the sofa (`game-ui-motion`).

## Phone headset + pad (`apps/shared/phone-vr.js`)

The player cannot see their hands. Read `phone-vr-controls` too.

- While the pad was used in the last minute: gaze-dwell on the world and the quick buttons rest, hints show the pad's letters, and menu pages are driven by d-pad, stick, A, B, LB/RB.
- Host hooks: `padHit(n, core)` returns true when the button does something in this scene; `padKeys(core)` returns the rows of the button map. The map (⧉) floats in front of the eyes, pauses the world, and lights up the button being pressed.
- Right stick = 30° snap turn. The stick walks where the eyes look. A vehicle turns the seat with it. Holding ⧉ recentres. R3 must not recentre: it is a game button.
- A request from another person ignores presses for its first 0.8 s.
- `Pad.vr` is true inside the headset: page focus, the page help and hold-to-portal are off.

## Before shipping

- [ ] `node tools/pad-check.js` prints ✅ for every page (server on 8080). A new page or game must be added to `PAGES` in that file with a `play()` that starts it, moves, acts, pauses and resumes; the tool fails on any page it does not know.
- [ ] The new game has a card in «يدي» (`mypad.js`, the controls per game list).
- [ ] Both `fakePad` modes tried (`android` and `std`).
- [ ] Say plainly when it was not tried on the real pad.

## Lessons

- A test that runs at 5 fps makes a short press look long (the engine counts seconds). Release after one frame when testing short presses.
- The engine swallows the press that was already down when the page opened. Tests send one extra tap first.
- Elements hidden with `visibility:hidden` in the headset still hold the current action names; elements with `display:none` do not.
- A list with one `onclick` for all its buttons is not a button. The engine skips it when it holds more than two buttons.
- When a car turns, the player's seat must turn with it, or "forward" on the stick stops matching the eyes.
