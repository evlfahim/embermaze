# EmberMaze

A deterministic daily browser maze where embers ignite corridors and raise heat pressure, forcing the player to reroute before the maze closes in.

![EmberMaze screenshot](docs/screenshots/embermaze.png)

## Why EmberMaze

| Alternative | EmberMaze's edge |
| --- | --- |
| Generic static mazes | Embers spawn and ignite corridors over time — the maze is never the same twice |
| Firebase/network-dependent maze games | Fully offline, local-only, no accounts or servers |
| 3D-only mazes | Pure 2D grid logic, easy to read and embed |
| One-off mazes | Deterministic daily seed (`YYYY-MM-DD`) — everyone gets the same maze each day, with replayability and best-time tracking |

## Features

- Daily seed from the current date with deterministic maze generation (FNV-1a hash + mulberry32)
- Embers spawn and ignite corridors over time; lit cells become blocked
- Heat pressure meter that rises as embers spread (calm → warning → critical → maxed)
- Forced rerouting: the suggested path is redrawn as corridors ignite; standing on a lit cell ends the run
- Score, best-time tracking, and localStorage persistence (every finished run is recorded)
- Keyboard (arrows/WASD), touch swipe, and on-screen D-pad controls
- Pure, dependency-free core (`src/core`) separated from rendering — embeddable as a plugin
- Unit-tested maze generation, ember spread, heat rules, pathfinding, and scoring

## Install and run

```bash
npm install
npm run dev      # start the dev server (default http://localhost:5173)
```

Other scripts:

```bash
npm test         # run the unit test suite (Vitest)
npm run build    # type-check + production build into dist/
npm run preview  # serve the production build locally
```

## How to play

- Reach the exit before the maze closes in.
- Embers spawn and ignite corridors over time; lit cells become blocked.
- The heat pressure meter rises as embers spread. At the max threshold the run ends.
- If you stand on a lit cell, the run ends.
- Controls: arrow keys / WASD, swipe on touch screens, or the on-screen D-pad.
- A suggested path is drawn on the canvas (cyan when clear, red when blocked); follow it or reroute.

## Daily seed behavior

- The maze is generated from a seed string. By default the seed is the current date in `YYYY-MM-DD` format (local time), so every player gets the same maze each day.
- The same seed always produces the same maze, ember sequence, and RNG stream.
- Use the prev/next day buttons to play previous or next days, or enter a custom seed in the seed field for a private/custom maze.
- Prev/next buttons shift date seeds (`YYYY-MM-DD`) by calendar days. Custom seeds keep their identity via a day-offset suffix (e.g. `custom` → `custom-d1` → `custom-d2`), so prev/next still moves through days without discarding the custom seed.
- Best time and score per seed are stored in `localStorage` under `embermaze:best:v1`. Every finished run (win or loss) is recorded; the stored best is the highest-scoring run for that seed (ties broken by lower elapsed time).

## Project layout

```
src/core/    Pure, dependency-free game logic (no DOM, no browser APIs)
src/ui/      Canvas rendering, HUD, input, game loop (browser only)
src/main.ts  Entry point wiring the UI to the DOM
```

Core modules:

- `rng.ts` — `hashString`, `mulberry32`, `createRng`, `rngInt`
- `maze.ts` — `generateMaze`, `canMove`, `neighbor`, `inBounds`, `cellIndex`, wall constants
- `embers.ts` — `createEmberState`, `spawnEmber`, `spreadEmbers`, `isLit`
- `heat.ts` — `heatPressure`, `heatLevel`, `DEFAULT_THRESHOLDS`
- `pathfinding.ts` — `findPath` (BFS, supports blocked cells)
- `score.ts` — `scoreRun`, `formatTime`
- `seed.ts` — `isDateSeed`, `shiftSeed`

## Wrapping `src/core` as a plugin

`src/core` is pure TypeScript with zero runtime dependencies and no DOM access, so it can be embedded anywhere:

- **Browser ESM / iframe widget**: import the module directly, e.g. `import { generateMaze, createRng } from './src/core/index.ts'` (or build it with your own bundler).
- **npm package**: publish `src/core` as a package with `"type": "module"` and an `exports` map pointing at `index.ts` (or a compiled `dist/index.js`). Consumers do `import { generateMaze } from 'embermaze-core'`.
- **Node**: the core runs in Node as-is (no browser globals), so it can be used for server-side daily-seed generation or headless simulation.

Example usage:

```ts
import { generateMaze, createRng, spawnEmber, spreadEmbers, heatPressure, findPath } from 'embermaze-core';

const maze = generateMaze(21, 21, '2026-12-01');
const rng = createRng('2026-12-01-embers');
const state = { lit: new Set<number>(), emberCount: 0 };
spawnEmber(maze, state, rng);
spreadEmbers(maze, state, rng);
const heat = heatPressure(state.lit.size, maze.cols * maze.rows);
const path = findPath(maze, maze.start, maze.exit, (x, y) => state.lit.has(y * maze.cols + x));
```

The UI layer (`src/ui/game.ts`) is a thin shell over this core; the core never imports from the UI.

## Testing

`npm test` runs Vitest over `src/core/*.test.ts`: deterministic daily seed, maze solvability/connectivity/wall consistency, ember spawn/spread determinism, heat-pressure math and thresholds, pathfinding, scoring, and seed shifting.
