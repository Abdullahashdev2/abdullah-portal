---
name: game-ui-motion
description: Required checklist for any menu, HUD, pause screen, title screen, sheet, toast, button or navigation change in apps/ninja-worlds (and other games here) — focus/gamepad/TV-remote navigation, transitions, UI sounds, text sizes, safe areas. Use before editing index.html CSS/markup, menuNav/menuPoll/menuSelect/menuBack, PZ_IC, togglePause, controls.js or tv.js, and before every release that touches UI.
---

# Game UI and motion: console-grade menus on phone, TV and gamepad

A player on a sofa with a TV remote, a child with a phone, and someone with a gamepad must all move through every menu without touching the screen, see exactly where they are, and never wait for an animation. Navigation is the first thing a player judges; "ugly buttons" is a release blocker.

For overall visual direction (palette, type, avoiding generic AI looks) also read `frontend-design`.

## How navigation works today (read before changing it)

- `main.js`: `activeMenu()` finds the open menu, `menuButtons(m)` lists its buttons, `menuNav(dir)` moves `navIdx` by ±1 and puts `.navfocus` on the button, `menuSelect()` clicks it, `menuBack()` closes the top sheet (`#modePick`, `#keypad`, `#volSheet`, `#codeSheet`, `#ctlSheet`, `#prog`, `#radio`, `#tv`…), `menuPoll(dt)` reads gamepad (A=0, B=1, d-pad 12/13, stick axis 1) and the phone remote (`remote.my`) every frame with `navCool` 0.26 s repeat. Keyboard arrows call `menuNav` in the keydown handler.
- Limitation: navigation is **one-dimensional** (up/down only) even in grids such as `.pzGrid` (pause tabs `data-pg=play|world|set`). Left/right on a grid must move left/right. When you touch navigation, move to **spatial navigation**: pick the nearest focusable in the pressed direction by comparing `getBoundingClientRect()` centres (primary axis distance + 2 × cross-axis distance), wrap only inside the current group, and in RTL remember that "right" on the d-pad means visually right (do not mirror the stick).
- Pause tiles: a button `<button id="pX">…</button>` inside a `.pzGrid` plus an entry in `PZ_IC` (id → icon name from `icons.js`) so it is decorated as an icon tile. New icons go in `icons.js` (`icon(name)`, 64 viewBox, stroke `currentColor`), not emoji.
- `.navfocus` style lives in `index.html` (gold outline + glow + `scale(1.03)`). Touch users never see it; gamepad/remote users always must.

## Hard rules

1. **Focus is always visible and always somewhere.** When a menu opens, focus its primary action (Resume / Play) on gamepad/remote/keyboard. Focus ring: ≥ 3 px, contrast ≥ 3:1 against both the tile and the backdrop, plus a scale (1.04–1.08) and lift; never colour-only. Remember the last focused item per menu and restore it on return.
2. **Every input reaches every action.** Touch, mouse, keyboard (arrows, Enter/Space, Escape/Backspace), gamepad (A select, B back, d-pad + left stick, LB/RB switch tabs), TV remote (arrows, OK=Enter, Back = `Escape`/`Backspace`/keyCode 10009 Tizen/461 webOS). Back always closes the topmost layer only; on the root pause screen Back resumes.
3. **Never block input with motion.** Transitions are 180–450 ms, but input is accepted from the first frame: a second press finishes the current animation instantly and acts. No `setTimeout` gates on buttons, no "wait for the fade". Opening a menu pauses the simulation in the same frame (`togglePause`).
4. **Timing and curves.** Focus move 120–180 ms; button press 80–120 ms down, 180 ms back; sheet/tab open 240–320 ms; full-screen change 350–450 ms. Enter with a spring (`cubic-bezier(.3,1.3,.5,1)` is already used; or CSS `linear()` springs), exit faster with ease-in (`cubic-bezier(.4,0,1,1)`, ~70% of the enter time). Stagger lists by 20–30 ms, capped at ~8 items (the `.pzGrid.in` stagger pattern). Animate only `transform` and `opacity` (and `filter` sparingly) — never `width/height/top/left`, which re-layout on weak TVs.
5. **Repeat feels like a console.** Hold on d-pad/stick: first repeat after 0.35 s, then every 0.11 s; stick dead zone 0.5 to start, 0.3 to release (edge-detect buttons with a `prev` map like `gpPrev`). Use `dt`, not frame counts.
6. **Sound per action, soft and short** (see `game-audio-design`): focus move = tiny tick (≤ 40 ms, quiet), select = soft confirm, back = lower, softer version, tab switch = whoosh-lite, locked/invalid = muted low "thup" (never a buzzer). Route through `sfx` (`sfx.click`, `sfx.ui`, or a new method on `Sound` in `fx.js`), rate-limited so fast scrolling does not machine-gun.
7. **Reduced motion.** Under `@media (prefers-reduced-motion: reduce)` (and the in-game setting if added), replace slides/scales/staggers with 120 ms opacity fades, stop idle bobbing and parallax. Never remove the focus ring.
8. **10-foot sizes (TV, `body.tvmode` / `LITE`).** At 1080p: body text ≥ 24 px, labels/secondary ≥ 20 px, headings ≥ 36 px, focus targets ≥ 72 px tall, gaps ≥ 16 px. Keep important UI inside the 5% title-safe margin (`padding: 5vh 5vw`). Phones: body ≥ 15 px, nothing interactive under 44 × 44 px, and no text under 12 px anywhere (today `index.html` still has 10–13 px text: raise it when you touch that area). Use `clamp()` so one rule serves phone and TV.
9. **Safe areas.** Anything fixed to an edge uses `env(safe-area-inset-*)` (the existing `calc(… + env(safe-area-inset-top))` pattern). Landscape phones have notches on the left/right.
10. **Arabic RTL.** `dir="rtl"`, logical properties (`margin-inline-start`, `inset-inline-end`), numbers and icons placed for RTL reading; check arrows/chevrons point the right way.
11. **Readable over 3D.** Panels get a backdrop (`rgba(…, .7+)`). `backdrop-filter: blur()` is for desktop only: over a moving canvas the browser re-blurs every element every frame, which costs battery and flickers on phones. On `(pointer: coarse)` and in `body.lite` use a more solid colour instead. Text contrast ≥ 4.5:1.
12. **Performance.** Menus must not drop the game below 30 fps: no blur stacks, no box-shadow animations on many tiles at once (animate a pseudo-element's opacity instead), no layout thrash in `menuPoll`.

## Checklist before push

- [ ] Every new button reachable by keyboard, gamepad (A/B/d-pad/LB/RB) and the phone remote; Back closes only the top layer.
- [ ] Focus visible on open, restored on return; left/right works in grids.
- [ ] No transition longer than 450 ms; a second press during a transition works immediately.
- [ ] Each action has its sound; nothing harsh; no sound on page load.
- [ ] `prefers-reduced-motion` tested (Playwright `reducedMotion: 'reduce'`).
- [ ] Text sizes: no text < 12 px on phone; ≥ 24 px body at 1920×1080 TV mode.
- [ ] No horizontal overflow, nothing under the notch, no page errors.
- [ ] `node tools/ninja-swallow-check.js apps/ninja-worlds` prints ✅; `node tools/ninja-pad-check.js` ✅ if touch buttons changed (see `game-body-qa`).

## Lessons from 19.1 (portrait)

- The top bar is one flex row: in portrait with 5 hearts and 2-digit counters it pushed `#pauseBtn` off-screen (x = −20). Test the HUD with the fullest realistic state (max hearts, big numbers), not a fresh save. Buttons in a crowded row get `flex-shrink:0`; the rest may shrink or wrap.
- `position:fixed` without `left/top` in an RTL page sits at the top right: always give fixed widgets (like `#joy`) a default spot.
- The 🔄 button (`orient.js`) rotates with fullscreen + `screen.orientation.lock` from the top page (the portal iframe is same-origin, so it asks `window.top`). iOS Safari can't lock: it shows a clear «لف الجوال» message. Toasts and other top-left widgets must leave room for it (`body.hasRot`).
- Don't reference a `const` defined later in main.js from earlier top-level code (TDZ error, and a `try` around it silently skips the rest of the block).

## Lessons from 22 («قلب المدار»)

- `el.classList.toggle(name, value)` with `value === undefined` ignores the force and **flips the class every frame**. Always pass a real boolean: `toggle('warn', !!x)`. This made the pulse badge blink before the first pulse.
- On touch the world-ability button (`#rewBtn`) already shows the ability name and its ready state, so the keyboard pill (`#flipHud`, `#lumiHud`, `#waslHud`) is hidden with `@media (pointer:coarse)`. At 412×915 it sat over the attack button. Extra HUD (like the pulse timer) goes to the top on touch, under the toasts.

## Screenshot test (phone portrait, phone landscape, TV)

Serve the worktree (`python3 -m http.server <port>`), then a short Node script with `require('playwright')`, Chromium args `['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']`:

```js
const { chromium, devices } = require('playwright');
const SIZES = [['phone', devices['Pixel 7']], ['land', devices['Pixel 7 landscape']], ['tv', { viewport: { width: 1920, height: 1080 } }]];
for (const [name, dev] of SIZES) {
  const ctx = await browser.newContext({ ...dev, reducedMotion: 'no-preference' });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  /* TV: LITE is forced by localStorage nw_tv=1 (TV user agents get it automatically); body.tvmode is added when the phone controller connects */
  if (name === 'tv') await page.addInitScript(() => localStorage.setItem('nw_tv', '1'));
  await page.goto(URL);
  await page.waitForTimeout(4000);
  if (name === 'tv') await page.evaluate(() => document.body.classList.add('tvmode'));
  await page.keyboard.press('Escape'); await page.keyboard.press('ArrowDown'); await page.waitForTimeout(500);
  const bad = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth > innerWidth + 1,
    tiny: [...document.querySelectorAll('body *')].filter((e) => e.offsetParent && e.childNodes[0]?.nodeType === 3 && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < (innerWidth >= 1900 ? 24 : 12)).map((e) => e.id || e.className).slice(0, 20),
    focus: !!document.querySelector('.navfocus, :focus-visible'),
  }));
  await page.screenshot({ path: `${OUT}/${name}.png` }); console.log(name, bad, errs);
}
```

Then open every PNG with the Read tool and judge it like a demanding player: Is the focused item obvious from 3 m away? Is anything cramped, cut off, misaligned in RTL, or still emoji where an icon fits? Compare before/after side by side. Rendering in the emulator is slow: keep each test short, and say honestly that a real TV/phone was not checked if it was not.
