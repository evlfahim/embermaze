# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.1.0] - 2026-12-01

### Added
- Deterministic daily maze generation from a `YYYY-MM-DD` seed (FNV-1a hash + mulberry32 RNG)
- Ember spawning and corridor ignition over time; lit cells become blocked
- Heat pressure meter with calm/warning/critical/maxed thresholds; runs end at max heat
- Forced rerouting: suggested path redrawn as corridors ignite; standing on a lit cell ends the run
- Score, best-time tracking, and localStorage persistence (every finished run recorded; best = highest score per seed, ties broken by lower time)
- Keyboard (arrows/WASD), touch swipe, and on-screen D-pad controls
- Pure, dependency-free `src/core` (rng, maze, embers, heat, pathfinding, score, seed) separated from the browser UI
- Prev/next day buttons with sensible custom-seed handling (day-offset suffix)
- Unit tests for maze generation, ember spread, heat rules, pathfinding, scoring, and seed shifting
