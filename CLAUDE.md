# مدار (abdullah-portal): how to work here

A portal of games and calm places in Arabic: plain HTML + ES modules, three.js **r160** in `apps/saeq-albatal/lib/`, **no build step**, no npm packages in the pages. Hosted on Cloudflare Workers (static files + `worker.js`).

## The owner

- Reply in **simple Arabic** (Gulf). Short, clear, no jargon. Say honestly what was not tried on a real phone, headset, TV or controller.
- They plan big and dictate by voice: turn the message into a task list, keep their words, and work through the whole list without stopping to ask about things with an obvious answer.
- They play on an Android phone, a phone headset with lenses, a Bluetooth controller, and a TV. Every new thing is made for all of them: read `game-views` first.
- Keep the live screen current during important work: `live-screen`.

## Where things are

| | |
| --- | --- |
| عالم العوالم (worlds game) | `apps/ninja-worlds/` (`main.js`, `worlds.js`, `player.js`, `fx.js`; contemplation mode `calm.js`) · story `docs/ninja-worlds/STORY.md` · plan `ACTION_PLAN.md` |
| روقان (calm places) | `rawqan/` · realistic places `rawqan/villa.html?at=villa / shore / drive / ship` |
| رحّال and the flight «سماء مدار» | `apps/saeq-albatal/` (`index.html`, `sky.html`) |
| Shared engines | `apps/shared/`: `phone-vr.js` headset, `pad.js` controller, `place.js` + `villa/` realistic places, `sea.js`, `movie.js`, `vr-shell.js` the headset hall |
| Portal, TV home, controller page | `index.html` + `app.js`, `tv/`, `mypad.html` |
| News, versions, app list | `config.js` |
| Server | `worker.js`, `server/` |
| Skills | `.claude/skills/README.md`: read the matching one **before** editing |

## Commands

```bash
bash tools/ship-check.sh quick     # a few seconds: syntax, swallowed code, secrets, names, sizes. Run after every change
bash tools/ship-check.sh full      # before a release: also browser tests (body, time, controller), about 10 minutes
bash tools/ship-check.sh pad       # one step only
node tools/pad-check.js villa sky  # controller check for some pages
bash tools/promote.sh              # push dev, move main to it, wait for the deploy result
```

Local pages: `python3 -m http.server 8080` from the root, then `http://127.0.0.1:8080/`.

## Hard rules

1. **The repo is public.** No keys, tokens, personal emails, names, photos or codes. Keys live only in the Cloudflare dashboard; never ask for one in chat. An app that is not listed in `config.js` is private: don't name it in docs, news, public code or skills.
2. **Work on `dev`.** `main` deploys to production by itself; move it only with `tools/promote.sh` after the full check. No pull request unless asked. Never a bare `git stash`, never force-push `main`.
3. **Time is `dt` in seconds.** Never a `//` comment in the middle of a line that has code after it: use `/* */`.
4. **Budget:** under 400 draw calls (both eyes together in the headset), over 30 fps on a mid phone, no allocation in per-frame code, each file under 25 MB.
5. **GLSL:** never `smoothstep(a, b, x)` with a > b. Each `onBeforeCompile` variant needs its own `customProgramCacheKey`.
6. **Original or CC0 only.** Take the idea, not the character. No brand names in the interface. Third-party code and skills need MIT, Apache or CC0, with the licence file beside them.
7. **Every button works** by touch, controller, TV remote and inside the headset. A new page goes into `PAGES` and `VIEWS` in `tools/pad-check.js`.
8. No horizontal overflow from 320 × 640 to 1920 × 1080. Messages appear at the top with ✕.
9. Look at real screenshots before saying something is beautiful or fixed.

## A release

Version and news in `config.js`, `docs/ROADMAP.md`, `docs/roadmap-all-games.html` (then `node tools/roadmap-pdf.js`), `docs/VISION.md`, and `docs/ninja-worlds/ACTION_PLAN.md` when the worlds game changed. Full check, commit, `tools/promote.sh`, check the live site, then tell the owner in a few Arabic lines.
