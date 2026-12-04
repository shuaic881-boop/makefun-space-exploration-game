# Starlight Surveyor

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/shuaic881-boop/makefun-space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/shuaic881-boop/makefun-space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A complete, original space exploration game for the make.fun best space
exploration game bounty. Pilot the survey ship **Kestrel** across a star
map, scan six distinct worlds, and land the rover to collect samples —
before the mission clock runs out.

## How to play

- **WASD / arrow keys** — thrust (the ship drifts; thrust burns fuel)
- **E or click** — scan the nearest unscanned world in range
- **L** — land the rover near a world, launch again from the pad
- **A / D + Space** — drive and jump the rover on the surface
- **P** — pause

Fuel refills by docking at **Beacon-9** (the station in the middle of the
map). Scanning three worlds upgrades the scanner to long range. Asteroids
damage the hull; three hits end the mission. Survey all six worlds to win.

## Files

- `game/index.html` — the page; `game/src/main.js` — boot and game loop
- `game/src/config.js` — tuning, planets, palette
- `game/src/world.js` — space rules: flight, fuel, time, scanning, log
- `game/src/rover.js` — surface rules: driving, jumping, samples
- `game/src/render.js` — all drawing: star map, surface, HUD, log, panels
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesised sounds (WebAudio, no files)
- `game/src/shots.js` — the four screenshot scenes (`?shot=…`)
- `game/src/random.js` — seeded random

Play locally with `node serve.ts`, then open http://localhost:8080.
Hand in with `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

参赛：[make.fun · Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
