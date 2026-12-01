# EmberMaze

> A deterministic daily browser maze where embers ignite corridors and raise heat pressure, forcing the player to reroute before the maze closes in.

Task: EmberMaze: browser maze where embers ignite paths and force rerouting; better than generic mazes by adding heat pressure and daily seeds #game #web _(idea from Jarvis)_

## Why it is better than what exists
- generic static mazes with no dynamic pressure
- Firebase/network-dependent maze games
- 3D-only mazes that hide the core logic
- one-off mazes with no daily seed or replayability

## Features
- daily seed from date with deterministic maze generation
- embers spawn and ignite corridors over time
- heat pressure meter that rises as embers spread
- forced rerouting when lit paths become blocked or hot
- score, best-time tracking, and local persistence
- keyboard and touch controls
- pure core logic separated from rendering
- unit-tested maze generation, ember spread, and heat rules

## Stack
TypeScript + Vite + Vitest, plain browser UI, no paid services

## Becoming a plugin
Keep src/core pure and dependency-free; expose an EmberMaze class/ESM module so it can be embedded as a browser plugin, npm package, or iframe widget without the Vite app

## Steps
- [x] 1. npm create vite@latest . -- --template vanilla-ts; add vitest and configure npm test
- [x] 2. create src/core with seeded RNG, maze generator, ember spread, heat pressure, and path-finding rules
- [x] 3. write unit tests for deterministic daily seed, maze solvability, ember ignition, and heat-pressure thresholds
- [x] 4. build the browser UI shell with canvas rendering, HUD, and start/restart controls
- [x] 5. wire keyboard and touch input to player movement and ember/heat state
- [x] 6. add daily seed selection, run summary, score, and localStorage best-time persistence
- [x] 7. add ember spawning and corridor ignition loop with rerouting feedback
- [x] 8. add heat pressure meter and game-over/win states
- [x] 9. run npm test and npm run build; fix failures and verify the built game locally
- [x] 10. write README with run instructions, daily-seed behavior, and how to wrap src/core as a plugin
- [x] 11. Add explicit .js/.ts extensions to all relative imports in src/core (or ship a compiled dist) so plain Node ESM import of src/core/index.ts works
- [ ] 12. Fix shiftSeed so prev/next day buttons preserve custom seeds sensibly (or document the fallback)
- [ ] 13. Document that best-time persistence only records wins, or record losses too
- [ ] 14. Add a heat-pressure balance tweak (faster threshold or more embers per tick) so heat actually ends runs
