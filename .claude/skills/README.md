# Project skills (Claude Code)

Claude Code loads every `<name>/SKILL.md` here automatically; the `description` in each file says when it applies. Read the matching skill **before** editing, and run its checklist before pushing. Several can apply at once (e.g. a new world → design-story + graphics-perf + speed-time + audio + ui-motion).

## Our own skills (written for «عالم العوالم», `apps/ninja-worlds`)

| Skill | Use it when you… |
| --- | --- |
| `game-speed-time` | change anything that moves or counts down: frame loop, speeds, timers, day/night, toasts. |
| `game-body-qa` | change character animation, physics, contact (grab/hang/climb), enemies, touch buttons. |
| `game-views` | **start any new game, world or app**: the owner's rule of three views (contemplation, virtual reality, gamepad), the card to fill before coding. |
| `gamepad-first` | **every new game, world, page or menu**, and any change to buttons, focus or controls: the owner plays everything with a gamepad (phone, TV, phone headset). Check with `node tools/pad-check.js`. |
| `game-ui-motion` | touch menus, HUD, pause/title screens, navigation (gamepad/TV remote/keyboard), transitions, text sizes, safe areas. |
| `threejs-graphics-perf` | add meshes, worlds, materials, lights, shadows, post-processing, models; check draw calls and the lite/TV path. |
| `webxr-vr` | work on headset/VR play: session, loop, rig, comfort, controllers, VR menus. |
| `phone-vr-controls` | control anything inside a phone-in-headset viewer: headset Bluetooth buttons, gaze, in-headset menus and settings, learning the buttons, recovery. |
| `game-audio-design` | add or change sounds, music, ambience, UI sounds, volume, ducking. |
| `game-security` | touch saves, unlocks/paid content, PeerJS messages, calls, uploads, service worker, headers, server functions, secrets. |
| `game-design-story` | design worlds, quests, monsters, bosses, dialogue, difficulty, rewards; keep `docs/ninja-worlds/STORY.md` consistent. |
| `tv-edition` | make anything run on a TV (weak GPU, little RAM, strong video chip): روقان TV video loops, shader precision, TV weight budget, 10-foot layout, remote, `tvcheck.html`. Ideas taken (not copied) from public TV skills: callstackincubator/agent-skills (react-native-tv-best-practices) and a 10-foot UI checklist. |
| `security-audit-and-action-plan` | are asked for a full security audit (40 checks + game checks G1–G8) and the living plan in `docs/security/` (Arabic). |

## Vendored skills (third-party, licence inside each folder)

| Skill | Source · licence | Use it when you… |
| --- | --- | --- |
| `frontend-design` | anthropics/skills · Apache-2.0 | design a new page/screen's overall visual direction (portal, front menus). |
| `threejs-performance` | CloudAI-X/threejs-skills · MIT | need three.js API detail on renderer.info, merging, instancing, LOD, shadows, compile stalls. |
| `threejs-geometry` | CloudAI-X/threejs-skills · MIT | build geometry, InstancedMesh, merged/batched meshes, custom attributes. |
| `threejs-lighting` | CloudAI-X/threejs-skills · MIT | tune lights, shadows, environment lighting. |
| `threejs-shaders` | CloudAI-X/threejs-skills · MIT | write GLSL / ShaderMaterial / onBeforeCompile patches. |
| `threejs-postprocessing` | CloudAI-X/threejs-skills · MIT | add or change screen effects (bloom, grading). |
| `threejs-webxr` | CloudAI-X/threejs-skills · MIT | need three.js WebXR API detail (controllers, hands, rigs). |
| `hz-immersive-designer` | meta-quest/agentic-tools · Apache-2.0 | design or review a VR scene or menu: comfort, distance, text size, layout, accessibility. |
| `hz-panel-designer` | meta-quest/agentic-tools · Apache-2.0 | design a panel read through headset lenses: contrast, target size, focus states, back navigation. |
| `threejs-labels` | CloudAI-X/threejs-skills · MIT | put DOM/HTML (labels, a web page or an iframe) on or inside the 3D scene, CSS2D/CSS3D overlays, clicks through them. |
| `threejs-renderers` | full-stack-skills/threejs-skills · Apache-2.0 | tune the renderer itself: pixel ratio, colour space, render targets, CSS2D/CSS3D overlay renderers. |
| `webrtc` | claude-dev-suite/claude-dev-suite · MIT | work on peer-to-peer calls, data channels, screen sharing, STUN/TURN. |

The CloudAI-X skills target three.js r188; this repo runs **r160** — each has a project note at the top. When a vendored skill and one of our skills disagree, **our skill wins**.

## Adding a skill

Folder `.claude/skills/<kebab-name>/SKILL.md`, frontmatter `name` + `description` (say *when* to use it), then short, concrete rules that name real files/functions, a checklist, and how to verify. Vendor external skills only with a permissive licence (MIT/Apache-2.0/CC0…), keep the licence file in the folder, and read every line first (downloaded skills are untrusted; never run their scripts). Add the new skill to this table.
