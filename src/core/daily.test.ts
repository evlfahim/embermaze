import { describe, it, expect } from 'vitest';
import { generateMaze } from './maze.ts';
import { createRng } from './rng.ts';

describe('daily seed', () => {
  it('same date yields identical maze and rng sequence', () => {
    const m1 = generateMaze(15, 15, '2026-12-01');
    const m2 = generateMaze(15, 15, '2026-12-01');
    expect(Array.from(m1.walls)).toEqual(Array.from(m2.walls));
    const r1 = createRng('2026-12-01');
    const r2 = createRng('2026-12-01');
    for (let i = 0; i < 50; i++) expect(r1()).toBe(r2());
  });

  it('different dates yield different mazes', () => {
    const a = generateMaze(15, 15, '2026-12-01');
    const b = generateMaze(15, 15, '2026-12-02');
    expect(Array.from(a.walls)).not.toEqual(Array.from(b.walls));
  });
});
