# Sunset Harbor Kart

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/aigaii/sunset-harbor-kart/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/aigaii/sunset-harbor-kart/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

A complete kart racer built for the make.fun bounty
**Make the best kart racer game** (`best-kart-racer-game-20261222-1600`).
Eight karts line up on a harbor grid at sunset — past the lighthouse,
through the market esses, under the ferris wheel, around the dockyard
hairpin — and only one crosses the finish first.

## How to play

Serve the `game/` folder with any static HTTP server and open `index.html`
in a desktop browser. No build step, no network, no libraries: plain
JavaScript and canvas 2D, with every kart, palm and sound generated in code.

- **Grand Prix** — 3 laps against 7 rival karts with items.
- **Sprint** — one flat-out lap, same grid.
- **Time Trial** — 3 laps alone against the clock and your best lap.

Controls:

- **↑ / W** accelerate, **↓ / S** brake, **← → / A D** steer.
- **SPACE** use the item in your slot. Item boxes (the glowing `?` cubes,
  three across the road) deal out **Turbo**, **Shield**, **Banana** and a
  homing **Rocket** — the further back you are, the better the draw.
- **SHIFT** while steering drifts: blue sparks, then orange — release for
  a drift turbo. Boost pads on the asphalt fire you forward too.
- Coins raise your top speed a little each. Sand shoulders and rival
  bumpers slow you down; bananas spin you out unless your shield is up.
- **P** pause, **R** restart, **M** sound on/off.

The HUD keeps the whole race in view: item slot and coin count top-left,
time and lap counter top-right, your position huge in the bottom-left,
speed and boost meter bottom-right, and a live minimap with every kart
on it. Rivals race the line, ease off when they run away with it, fight
back when they fall behind, drop bananas, and can be rocketed, slipped
and out-drifted on the way to a full results table.

## Layout

- `game/index.html` — the stage shell.
- `game/src/main.js` — track, physics, rivals, items, HUD, menus, results.
- `game/src/art.js` — every drawing: karts, palms, signs, lighthouse,
  ferris wheel, start gantry, item boxes, coins.
- `game/src/audio.js` — synthesized engine, pickups, rockets, fanfare.
- `screenshots/` — four real renders: menu, starting grid, mid-race, results.
- `main.ts` — copies `game/` and `screenshots/` to the output directory and
  writes `dossier.json` via `vendor/makefun-game.ts`.
