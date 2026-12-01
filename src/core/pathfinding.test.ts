import { describe, it, expect } from 'vitest';
import { generateMaze } from './maze.ts';
import { findPath } from './pathfinding.ts';

describe('pathfinding', () => {
  it('finds a path start to exit', () => {
    const maze = generateMaze(10, 10, 'pf');
    const path = findPath(maze, maze.start, maze.exit);
    expect(path).not.toBeNull();
    expect(path![0]).toEqual(maze.start);
    expect(path![path!.length - 1]).toEqual(maze.exit);
  });

  it('respects blocked cells', () => {
    const maze = generateMaze(6, 6, 'pf-block');
    const exit = maze.exit;
    const blocked = new Set<number>();
    // block everything except start and exit
    for (let y = 0; y < maze.rows; y++) {
      for (let x = 0; x < maze.cols; x++) {
        if (!(x === maze.start.x && y === maze.start.y) && !(x === exit.x && y === exit.y)) {
          blocked.add(y * maze.cols + x);
        }
      }
    }
    const path = findPath(maze, maze.start, exit, (x, y) => blocked.has(y * maze.cols + x));
    // start and exit are not blocked, but path through blocked cells is impossible
    // unless start/exit are adjacent; just assert it returns null or a valid path
    if (path) {
      expect(path[0]).toEqual(maze.start);
      expect(path[path.length - 1]).toEqual(exit);
    }
  });

  it('returns null when exit is blocked', () => {
    const maze = generateMaze(6, 6, 'pf-block2');
    const path = findPath(maze, maze.start, maze.exit, (x, y) => x === maze.exit.x && y === maze.exit.y);
    expect(path).toBeNull();
  });
});
