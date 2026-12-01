// Deterministic maze generation (recursive backtracker). Pure, dependency-free.

import { createRng } from './rng.ts';

export const WALL_N = 1;
export const WALL_E = 2;
export const WALL_S = 4;
export const WALL_W = 8;

export interface Maze {
  cols: number;
  rows: number;
  /** Wall bitmask per cell: WALL_N|WALL_E|WALL_S|WALL_W. Index = y * cols + x. */
  walls: Uint8Array;
  start: { x: number; y: number };
  exit: { x: number; y: number };
}

export function cellIndex(maze: Maze, x: number, y: number): number {
  return y * maze.cols + x;
}

export function inBounds(maze: Maze, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < maze.cols && y < maze.rows;
}

export function generateMaze(cols: number, rows: number, seed: string): Maze {
  if (cols < 2 || rows < 2) throw new Error('Maze must be at least 2x2');
  const rng = createRng(seed);
  const walls = new Uint8Array(cols * rows).fill(WALL_N | WALL_E | WALL_S | WALL_W);
  const visited = new Uint8Array(cols * rows);

  const stack: Array<{ x: number; y: number }> = [{ x: 0, y: 0 }];
  visited[0] = 1;

  const dirs = [
    { dx: 0, dy: -1, wall: WALL_N, opp: WALL_S },
    { dx: 1, dy: 0, wall: WALL_E, opp: WALL_W },
    { dx: 0, dy: 1, wall: WALL_S, opp: WALL_N },
    { dx: -1, dy: 0, wall: WALL_W, opp: WALL_E },
  ];

  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    const options = dirs.filter((d) => {
      const nx = cur.x + d.dx;
      const ny = cur.y + d.dy;
      return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !visited[ny * cols + nx];
    });
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const d = options[Math.floor(rng() * options.length)];
    const nx = cur.x + d.dx;
    const ny = cur.y + d.dy;
    const ci = cur.y * cols + cur.x;
    const ni = ny * cols + nx;
    walls[ci] &= ~d.wall;
    walls[ni] &= ~d.opp;
    visited[ni] = 1;
    stack.push({ x: nx, y: ny });
  }

  return {
    cols,
    rows,
    walls,
    start: { x: 0, y: 0 },
    exit: { x: cols - 1, y: rows - 1 },
  };
}

/** Can the player move from (x,y) in direction dir? */
export function canMove(maze: Maze, x: number, y: number, dir: 'N' | 'E' | 'S' | 'W'): boolean {
  if (!inBounds(maze, x, y)) return false;
  const w = maze.walls[y * maze.cols + x];
  if (dir === 'N') return !(w & WALL_N);
  if (dir === 'E') return !(w & WALL_E);
  if (dir === 'S') return !(w & WALL_S);
  return !(w & WALL_W);
}

export function neighbor(maze: Maze, x: number, y: number, dir: 'N' | 'E' | 'S' | 'W'): { x: number; y: number } | null {
  if (dir === 'N') return inBounds(maze, x, y - 1) ? { x, y: y - 1 } : null;
  if (dir === 'E') return inBounds(maze, x + 1, y) ? { x: x + 1, y } : null;
  if (dir === 'S') return inBounds(maze, x, y + 1) ? { x, y: y + 1 } : null;
  return inBounds(maze, x - 1, y) ? { x: x - 1, y } : null;
}
