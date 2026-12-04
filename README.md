# Starlight Cartographer — Survey of the Veyl Reach

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Mumet69/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Mumet69/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Pilot the survey ship **Kestrel** into the uncharted Veyl Reach. Six worlds circle
the star Solmar, and nobody knows what any of them holds. Fly close, scan each
world to reveal its riches, harvest the resource nodes that appear, mind your
fuel and your hull — and finish the survey: **chart all 6 worlds and gather
60 cargo**.

## How to play

Serve `game/` with any static server (for example `python3 -m http.server`
inside `game/`) and open `index.html` in desktop Chrome. The game runs fully
offline — no network, no build step.

- **W / A / S / D** or arrow keys — thrust, steer, brake (Space also brakes)
- **Click** — plot a nav course; click a nearby world to scan it
- **E** — scan a world in range
- **P** — pause · **R** — restart · **M** — mute

Fuel burns on every thrust. Refuel at **Haven Ring** station or gather drifting
helium wisps. Asteroid belts and Solmar's flare zone damage the hull. Charting
a world logs a discovery and reveals harvestable nodes; collecting cargo earns
credits. The star-map minimap tracks every world, your ship, and your nav route.

## Layout

- `main.ts` — entrypoint: copies `game/` + `screenshots/` to the output dir and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `game/index.html` — page, HUD panels and overlays
- `game/style.css` — survey-instrument interface styling
- `game/main.js` — game loop, input, camera, scanning, hazards, mission
- `game/world.js` — seeded generation of the Veyl Reach star map
- `game/ship.js` — the Kestrel: thrust/drift physics and silhouette
- `game/planets.js` — drawing the star, station, planets and harvestables
- `game/hud.js` — resource bars, mission tracker, discovery log, overlays
- `game/audio.js` — synthesized WebAudio survey sounds
- `game/shots.js` — screenshot presets (`?shot=orbit|scan|map|complete`)
- `screenshots/` — real renders of the game's own code

<!-- x8txzvb2 -->
