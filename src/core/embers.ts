// Ember ignition and spread rules. Pure, dependency-free.

import type { Maze } from './maze.ts';
import { inBounds, canMove } from './maze.ts';

export interface EmberState {
  /** Set of lit cell indices (y * cols + x). */
  lit: Set<number>;
  /** Number of embers currently alive. */
  emberCount: number;
}

export function createEmberState(): EmberState {
  return { lit: new Set(), emberCount: 0 };
}

/** Spawn an ember at a random unlit cell (seeded rng). Returns spawned index or -1. */
export function spawnEmber(maze: Maze, state: EmberState, rng: () => number): number {
  const total = maze.cols * maze.rows;
  const unlit: number[] = [];
  for (let i = 0; i < total; i++) {
    if (!state.lit.has(i)) unlit.push(i);
  }
  if (unlit.length === 0) return -1;
  const idx = unlit[Math.floor(rng() * unlit.length)];
  state.lit.add(idx);
  state.emberCount += 1;
  return idx;
}

/** Spread fire: every lit cell ignites one random open neighbor (seeded rng). */
export function spreadEmbers(maze: Maze, state: EmberState, rng: () => number): number {
  const litArr = [...state.lit];
  let newLit = 0;
  for (const idx of litArr) {
    const x = idx % maze.cols;
    const y = Math.floor(idx / maze.cols);
    const neighbors: number[] = [];
    const dirs = [
      { dx: 0, dy: -1, dir: 'N' as const },
      { dx: 1, dy: 0, dir: 'E' as const },
      { dx: 0, dy: 1, dir: 'S' as const },
      { dx: -1, dy: 0, dir: 'W' as const },
    ];
    for (const d of dirs) {
      const nx = x + d.dx;
      const ny = y + d.dy;
      if (!inBounds(maze, nx, ny)) continue;
      if (!canMove(maze, x, y, d.dir)) continue;
      const ni = ny * maze.cols + nx;
      if (!state.lit.has(ni)) neighbors.push(ni);
    }
    if (neighbors.length === 0) continue;
    if (rng() < 0.5) {
      const pick = neighbors[Math.floor(rng() * neighbors.length)];
      state.lit.add(pick);
      newLit += 1;
    }
  }
  return newLit;
}

export function isLit(state: EmberState, x: number, y: number, cols: number): boolean {
  return state.lit.has(y * cols + x);
}
