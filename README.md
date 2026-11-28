# Gobble Dash — A Turkey Escape

![make.fun](https://make.fun/badge/turkey-run-game-01.svg)
![rank](https://make.fun/badge/turkey-run-game-01/reonakisaragi4-bot/turkey-run-game-01/rank.svg)
![reward](https://make.fun/badge/turkey-run-game-01/reonakisaragi4-bot/turkey-run-game-01/reward.svg)

A 3D turkey escape game built for the [make.fun "Make the best turkey escape game" bounty](https://make.fun/bounty/turkey-run-game-01).

Thanksgiving is coming and you are the main course. Sprint down the farm lane as a turkey with the farmer and his cleaver right behind you: dodge the glowing oven, jump the hay bales and fences, slide under the swinging carving knives, gobble up corn and pumpkin pie — and reach the forest 1,500 m away before he catches you.

## How to play

Serve `game/` with any static server (`node serve.ts`, then open http://localhost:8080) and play in a desktop browser. No network request is needed once the page loads — three.js is vendored under `game/vendor/`.

- **← → / A D** — change lane
- **Space / ↑ / W** — jump (over hay bales and fences)
- **↓ / S** — slide (under the swinging knives)
- **Mouse** — click jumps, swipe down slides
- **C** — chase / close camera, **P** — pause, **R** — restart, **M** — mute

The HUD shows score, distance, speed and corn, three lives, a farmer-gap meter that turns red when he closes in, and a progress bar to the forest. Three stumbles — or letting the farmer close the gap entirely — gets you caught; reaching 1,500 m means you escaped. The game has a title screen, a pause screen, caught and escaped end screens with restart, and a WebAudio synth soundtrack (gobbles, dings, thuds, fanfare) with no audio files.

## Layout

- `game/index.html` — the page, HUD and overlays
- `game/src/config.js` — tuning numbers and colours
- `game/src/random.js` — seeded random helpers
- `game/src/turkey.js` — the turkey, farmer, hazards and pickup meshes
- `game/src/farm.js` — the autumn farm: dirt track, fences, trees, pumpkins, barn, forest gate
- `game/src/world.js` — the run: lanes, collisions, farmer chase, scoring, escape
- `game/src/sound.js` — WebAudio synth, no audio files
- `game/src/input.js` — keyboard and mouse, held and edge-triggered
- `game/src/hud.js` — HUD and title / pause / end overlays
- `game/src/shots.js` — screenshot staging for `?shot=start|play|chase|end`
- `game/src/main.js` — boot, the fixed-step loop, camera, and the `?selftest=1` check
- `game/vendor/three.min.js` — vendored three.js, loaded offline
- `main.ts` — writes `game/` and `screenshots/` to the output dir with `dossier.json`
- `shots.json` — the four screenshots and their staging queries

## Self-test

`node selftest.mjs` serves the game, runs the in-page `?selftest=1` check (13 checks: load, start, score, lane change, jump, oven collision, farmer closing in, escape, end screen, restart, no page errors) and captures the four screenshots. Last run: 13/13, 0 console errors.
