// BFS path-finding over maze corridors. Pure, dependency-free.

import type { Maze } from './maze.ts';
import { inBounds, canMove } from './maze.ts';

export type Dir = 'N' | 'E' | 'S' | 'W';
const DIRS: Dir[] = ['N', 'E', 'S', 'W'];

/**
 * Find a path from `from` to `to` through open corridors.
 * `isBlocked(x, y)` may exclude lit/hot cells. Returns array of cells
 * (including both endpoints) or null if unreachable.
 */
export function findPath(
  maze: Maze,
  from: { x: number; y: number },
  to: { x: number; y: number },
  isBlocked: (x: number, y: number) => boolean = () => false,
): Array<{ x: number; y: number }> | null {
  if (!inBounds(maze, from.x, from.y) || !inBounds(maze, to.x, to.y)) return null;
  if (isBlocked(to.x, to.y) && !(to.x === from.x && to.y === from.y)) return null;

  const key = (x: number, y: number) => y * maze.cols + x;
  const prev = new Map<number, number>();
  const visited = new Set<number>([key(from.x, from.y)]);
  const queue: Array<{ x: number; y: number }> = [{ ...from }];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.x === to.x && cur.y === to.y) {
      const path: Array<{ x: number; y: number }> = [];
      let k = key(to.x, to.y);
      let node = { x: to.x, y: to.y };
      path.push(node);
      while (k !== key(from.x, from.y)) {
        const pk = prev.get(k);
        if (pk === undefined) break;
        node = { x: pk % maze.cols, y: Math.floor(pk / maze.cols) };
        path.push(node);
        k = pk;
      }
      return path.reverse();
    }
    for (const dir of DIRS) {
      if (!canMove(maze, cur.x, cur.y, dir)) continue;
      const nx = cur.x + (dir === 'E' ? 1 : dir === 'W' ? -1 : 0);
      const ny = cur.y + (dir === 'S' ? 1 : dir === 'N' ? -1 : 0);
      if (!inBounds(maze, nx, ny)) continue;
      const nk = key(nx, ny);
      if (visited.has(nk)) continue;
      if (isBlocked(nx, ny) && !(nx === to.x && ny === to.y)) continue;
      visited.add(nk);
      prev.set(nk, key(cur.x, cur.y));
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}
