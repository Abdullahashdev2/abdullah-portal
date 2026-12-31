---
name: phone-vr-controls
description: "Required guide for controlling anything shown in a phone-in-headset viewer (Cardboard style, such as a phone slotted into a plastic headset with built-in Bluetooth headphones): headset media buttons, gaze and dwell, in-headset menus and settings pages, learning the buttons, and recovering from lost fullscreen, audio or sensors. Use before touching phone-VR input, menus or settings, and before every release that touches them."
---

# Phone headset controls: easy with the headset's own buttons, impossible to get stuck

The phone is inside the headset. Nobody can touch the screen, see a DOM popup, or read a console. Every feature must work from the headset itself, and a mistake must never trap the player.

## What the headset can really send to a web page

| Control | Reaches the page? | How |
| --- | --- | --- |
| ⏯ play/pause | yes | `mediaSession` `play` **and** `pause` (treat both as one button) |
| ⏭ / ⏮ | yes | `nexttrack` / `previoustrack` (some headsets: long press on volume ＋/－) |
| ⏹ ⏩ ⏪ | sometimes | `stop`, `seekforward`, `seekbackward` |
| Volume ＋/－ | **no** | Android keeps it; never design around it |
| Bluetooth remote / keyboard | yes | `keydown`, or the Gamepad API |
| Bluetooth gamepad | yes | `apps/shared/pad.js`; the full mapping and the button map in front of the eyes are in `gamepad-first` |
| Screen lever or capacitive pad | as a touch | `pointerdown`; but the headset's walls also touch the screen by accident |

Media buttons only arrive while the page owns the active media session:
- Play a **looping, almost silent** audio of **at least 5 s** (Chrome ignores shorter ones), started from a user gesture. Set `metadata` and `playbackState = 'playing'`.
- Another app, a call or speech recognition can take it away. Check once a second and `play()` again if it is paused (not while speech recognition is listening, and only while the page is visible).
- Clear every handler and free the audio on exit.

## Input rules

1. **Three complete ways, each enough alone:** gaze + dwell; gaze + one button; buttons only with the head at rest. Test each one alone from entering to leaving.
2. **One funnel.** Every source becomes a raw name (`ms:pp`, `key:Enter`, `pad:0`, `tap`), then a meaning (`sel`, `next`, `prev`, `menu`). Nothing acts on a raw event directly.
3. **One press counts once.** The same press can arrive as a media action and a key event: drop the same meaning from a different source within ~260 ms, and the same raw signal within ~90 ms (bounce). Ignore `e.repeat` except for arrows.
4. **Inside a menu:** `next` = next button (wraps), `prev` = previous button, and at the first button it goes back; with no button focus, `prev` = back at once. `sel` activates. The whole tree must be reachable this way.
5. **One highlight is the truth.** Button focus and gaze hover must never both show. While buttons drive the focus, hide the reticle and stop the dwell timer. Gaze takes over only after a real head turn (> 7°) onto another button; slow drift does not count.
6. **Dwell:** 2 s by default, adjustable (1 / 1.5 / 2 / 3 s). A button that happens to be under the gaze when a panel opens is locked until the gaze leaves it, and only that one. ＋/－ repeat every 0.7 s while looked at.
7. **Never lock the player out.** Gaze selection can be switched off only after a real button signal has arrived in this session; until then it stays on.
8. **Touches on the screen** only reveal the exit button, unless the player taught us the lever.
9. **Let the player teach the buttons.** Headsets differ, and we usually cannot test the exact one. Ask for select / next / back one at a time, show the name of what arrived, refuse the same button twice, allow skip and timeout, save only names that match a strict pattern. Show "last button received" on the control page so a problem can be diagnosed without a cable.

## Menus and settings pages

- Panels live in the world: 1–1.5 m away, 8–10° below eye level, at most 50° wide and 45° tall, opaque (≥ .95 alpha: half-float linear blending makes .86 look see-through).
- Text ≥ 1.5° tall (42 px on a 1024 px wide, 1.2 m panel at 1.3 m); shrink long labels to fit, never below 24 px.
- **A page keeps the direction it was opened in.** Refreshing a value redraws in place; opening a sub-page does not re-centre on the current gaze, or the button runs away from the eye on every press. Re-place only if the head turned > 70° or the player moved > 0.7 m.
- Going back returns to the parent page **and** to the button that opened it.
- One panel at a time. Messages attach above the open panel and never cover its buttons.
- Snap to the nearest button when the gaze falls between two (28 px), **except on consent and confirmation panels**, where only a direct look counts.
- Consent panels ignore button presses for the first 0.8 s: the press was meant for something else. Leaving and resetting ask first, with "no" focused.
- Focus = a thick white ring **and** a slightly bigger button, plus a short soft tick (`game-audio-design`). State = words ("شغّال / طافي"), not colour alone.
- Show the time and battery: the player cannot see the phone's status bar.
- Every setting keeps today's behaviour as its default, is clamped and validated when loaded, and "reset" never wipes the lens calibration.

## Pointing at a page or a picture (a web page on a screen in the world)

- The gaze is the pointer, but looking alone never clicks: reading a page rests the eyes on links all the time. A button clicks where the player looks; without buttons, a visible "press" quick button arms one single dwell click.
- Offer a **watch mode** for video: no pointer, no mouse moves (they keep the player's controls on screen), select = play/pause, next = skip ahead, back = the toolbar.
- Something that opens while the player is being seated or moved must wait until they are still, then open in front of them.
- White pages hide a white reticle. Use a coloured dot with a white ring and a dark edge, about 1.7x bigger than the normal reticle.
- Smooth the pointer (`1 - exp(-14 dt)`): pressing a button on the headset shakes the head.
- Send scrolling in small steps every 40 ms, never one big jump. Arrows beside the page scroll while looked at.
- Make text bigger by asking the page for a smaller layout (960 px wide), not by moving the screen closer.
- A white page lights the room: cap the screen light, or the ceiling turns white in a dark cinema.

## Moments the player chose (sit, a two-person pose, a scene that starts elsewhere)

- The body turns to the moment, the head does not. If the target is more than 35° away from the view when it starts, **blink**: fade to dark in 0.17 s, correct the yaw while dark, fade back in 0.23 s. Never spin the world. If the target is already in view, touch nothing.
- Correct the button-focus yaw and re-place the open panel in the same dark moment.
- If the target is closer than about 0.5 m, turning the view also moves the eyes (they sit in front of the neck), so one correction misses by up to 80°. Keep correcting while the picture is dark until the error stays under 0.22 rad for 0.25 s (at most 1.6 s), then fade in.
- Test it with the head turned 90–150° away before the moment starts; a test that begins face to face hides this bug.
- Two large surfaces 2 mm apart (floor over lawn) flicker as coloured triangles in the headset. Keep at least 3 cm between them, and count wrong-coloured floor pixels from several standing points.

## A first-person view from a real animated body

- **Hold the view still while the player is still.** Eyes taken straight from the animated head sway 2–4 cm with the idle clip (up to 8 cm/s), which is camera movement the player did not start. Stabilise the **neck** (hold it inside a 5 cm dead zone, follow gently outside it) and add the neck-to-eye offset on top, so turning the head keeps its natural parallax. While walking, sitting down or blending a pose, follow the body and let the held offset fade out.
- The player's **own** body plays only calm idle and sitting clips while the headset is on. Stretching moved the eyes 4 cm, and talking, listening and laughing clips up to 10 cm. Other people still see the full clips, because their device animates the body itself. Measure every clip the body can play, not only the idle ones.
- Measure it: record the camera for 10–20 s with the head at rest. Standing: under 1 cm; sitting: under 1.5 cm.
- Move the eyes forward (up to 12 cm) as the player looks down, as a real neck does; otherwise they look into the open neck of the body.
- Look straight down at the body standing, sitting and on the floor: hands sunk into cloth show up only from there.

## Staying alive

- **Fullscreen lost** (a finger or the headset wall hit the edge): stay in the headset view, show the exit button, and ask for fullscreen again on the next `pointerup` (for touch, `pointerdown` and a prevented `click` do not count as a user gesture).
- **Sensor silent > 4 s, or the page came back:** restart it and correct the yaw so the world does not jump (a relative sensor starts again from another zero).
- **Wake lock** is released when the page hides: request it again when visible.
- **Finish what a countdown started.** A button that skips a countdown must still run its ending (the welcome panel once stayed in front of the eyes forever).

## One core for every app (`apps/shared/phone-vr.js`)

- `PhoneVR(H)` holds the stereo lens pass, head tracking, gaze, buttons, cards, dock, lens fitting and settings. An app passes a host `H` (renderer, scene, pages, dock rows, `act`, gaze targets) and never copies the core. Working examples: `apps/ninja-worlds/phone-vr-game.js` and `rawqan/vr.js`. Preferences live in `nw_pvr`, so the lens is fitted once for all apps.
- Order each frame: `pre(dt)` (head and gaze) → move the world and the eye → `post(eye, dt)` → `render(dt)`.
- **Pause what the flat page was doing:** its render loop, its video, its keyboard listener and its media-button handlers. Restore all of them on exit, at the place the player was last in.
- **Entry needs a fresh tap.** Fullscreen, audio and sensors ask for a user gesture. If the module took so long to download that `navigator.userActivation.isActive` is false, ask for one more tap instead of failing. Preload the module when the player opens the page that has the button.

## Picture quality mistakes that a small screenshot hides

- **Check the sizes, not only the look:** print the render target (each eye = width ÷ 2) and the canvas. A canvas nobody sized stays 300×150, and a halving in the width formula blurs only sideways. Take one screenshot at the phone's real `deviceScaleFactor` (2.5) with quality fixed at "sharp" and read the menu text in it.
- **Anything sized in pixels grows in the headset.** `PointsMaterial` with `sizeAttenuation: false` turned stars into big squares: recompute the size from the eye texture (about 0.15° per star) and put it back on exit.
- **Two eyes double the draw calls.** Hide small far objects with `layers`, tighten at once when the count rises and relax slowly; remember the level a world needed so it does not swing.
- **Gaze alone must never undo something.** Dwell may stir a fire or call fireflies; blowing out a candle needs a button.
- **Resting mode:** after about 7 s without head movement hide the dot and the quick buttons; bring them back at the first real turn.

## Tests (Playwright, 915×412, `isMobile`, no headset needed)

- Wrap `navigator.mediaSession.setActionHandler` in `addInitScript` to capture the handlers, then call them: this is what Android does.
- Feed `DeviceOrientationEvent` every 50 ms like a sensor; compute the angle to a button from its panel matrix, then turn the "head" to it.
- Cover: each of the three ways alone; double signal; bounce; damaged `localStorage`; the learning wizard with swapped buttons; fullscreen lost; audio paused from outside; sensor off for 5 s and back at another angle; a request arriving mid-press; enter/leave twice with `renderer.info.memory` unchanged; < 400 draw calls for both eyes with a panel open.
- Wait for conditions, not fixed times: a software renderer runs at a few fps and `dt` is capped.
- Look at every page through the lens at `deviceScaleFactor: 2`.
- Say plainly that the real headset was not tested when it was not.
