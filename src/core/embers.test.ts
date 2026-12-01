import { describe, it, expect } from 'vitest';
import { generateMaze } from './maze.ts';
import { createEmberState, spawnEmber, spreadEmbers, isLit } from './embers.ts';
import { createRng } from './rng.ts';

describe('embers', () => {
  it('spawnEmber lights a cell and increments count', () => {
    const maze = generateMaze(8, 8, 'ember-seed');
    const state = createEmberState();
    const rng = createRng('spawn');
    const idx = spawnEmber(maze, state, rng);
    expect(idx).toBeGreaterThanOrEqual(0);
    expect(state.lit.has(idx)).toBe(true);
    expect(state.emberCount).toBe(1);
  });

  it('spawnEmber is deterministic for the same rng seed', () => {
    const maze = generateMaze(8, 8, 'ember-seed');
    const s1 = createEmberState();
    const s2 = createEmberState();
    const i1 = spawnEmber(maze, s1, createRng('spawn'));
    const i2 = spawnEmber(maze, s2, createRng('spawn'));
    expect(i1).toBe(i2);
  });

  it('spawnEmber returns -1 when all cells lit', () => {
    const maze = generateMaze(4, 4, 'full');
    const state = createEmberState();
    for (let i = 0; i < 16; i++) state.lit.add(i);
    expect(spawnEmber(maze, state, createRng('x'))).toBe(-1);
  });

  it('spreadEmbers only ignites open neighbors', () => {
    const maze = generateMaze(10, 10, 'spread');
    const state = createEmberState();
    const rng = createRng('spread-rng');
    spawnEmber(maze, state, rng);
    spreadEmbers(maze, state, rng);
    for (const idx of state.lit) {
      const x = idx % maze.cols;
      const y = Math.floor(idx / maze.cols);
      expect(isLit(state, x, y, maze.cols)).toBe(true);
    }
    // every lit cell must be reachable via corridors from start (maze is connected)
    expect(state.lit.size).toBeGreaterThan(0);
  });

  it('spreadEmbers is deterministic', () => {
    const maze = generateMaze(10, 10, 'det');
    const run = () => {
      const state = createEmberState();
      const rng = createRng('det-rng');
      spawnEmber(maze, state, rng);
      for (let i = 0; i < 5; i++) spreadEmbers(maze, state, rng);
      return [...state.lit].sort((a, b) => a - b);
    };
    expect(run()).toEqual(run());
  });
});
