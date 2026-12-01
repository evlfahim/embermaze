import { describe, it, expect } from 'vitest';
import { generateMaze, canMove, neighbor, WALL_N, WALL_E, WALL_S, WALL_W } from './maze.ts';
import { findPath } from './pathfinding.ts';

describe('maze generation', () => {
  it('is deterministic for the same seed', () => {
    const a = generateMaze(10, 10, '2026-12-01');
    const b = generateMaze(10, 10, '2026-12-01');
    expect(a.walls).toEqual(b.walls);
    expect(a.start).toEqual(b.start);
    expect(a.exit).toEqual(b.exit);
  });

  it('differs across seeds', () => {
    const a = generateMaze(10, 10, '2026-12-01');
    const b = generateMaze(10, 10, '2026-12-02');
    expect(Array.from(a.walls)).not.toEqual(Array.from(b.walls));
  });

  it('produces a solvable maze from start to exit', () => {
    for (const seed of ['2026-12-01', '2026-12-02', '2026-12-03', 'test-seed']) {
      const maze = generateMaze(12, 12, seed);
      const path = findPath(maze, maze.start, maze.exit);
      expect(path).not.toBeNull();
      expect(path![0]).toEqual(maze.start);
      expect(path![path!.length - 1]).toEqual(maze.exit);
    }
  });

  it('connects every cell (spanning tree)', () => {
    const maze = generateMaze(8, 8, 'connectivity');
    // BFS from start should reach all cells
    const seen = new Set([0]);
    const q = [{ x: 0, y: 0 }];
    while (q.length) {
      const c = q.shift()!;
      for (const dir of ['N', 'E', 'S', 'W'] as const) {
        if (!canMove(maze, c.x, c.y, dir)) continue;
        const n = neighbor(maze, c.x, c.y, dir)!;
        const k = n.y * maze.cols + n.x;
        if (!seen.has(k)) { seen.add(k); q.push(n); }
      }
    }
    expect(seen.size).toBe(8 * 8);
  });

  it('rejects tiny mazes', () => {
    expect(() => generateMaze(1, 5, 'x')).toThrow();
  });

  it('wall bitmask is consistent between adjacent cells', () => {
    const maze = generateMaze(6, 6, 'walls');
    for (let y = 0; y < maze.rows; y++) {
      for (let x = 0; x < maze.cols; x++) {
        const i = y * maze.cols + x;
        if (x + 1 < maze.cols) {
          const east = !(maze.walls[i] & WALL_E);
          const west = !(maze.walls[i + 1] & WALL_W);
          expect(east).toBe(west);
        }
        if (y + 1 < maze.rows) {
          const south = !(maze.walls[i] & WALL_S);
          const north = !(maze.walls[i + maze.cols] & WALL_N);
          expect(south).toBe(north);
        }
      }
    }
  });
});
