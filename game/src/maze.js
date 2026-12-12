// Maze generation and pathfinding. A depth is a grid of rooms carved by a
// randomised depth-first walk, then "braided": a few dead-end walls are knocked
// through so loops exist and a wrong turn is a detour, not always a full retrace.

import { shuffleWith } from './random.js';

export const DIRS = [
  { x: 1, y: 0, name: 'east' },
  { x: -1, y: 0, name: 'west' },
  { x: 0, y: 1, name: 'south' },
  { x: 0, y: -1, name: 'north' },
];

export function tileKey(x, y) {
  return `${x},${y}`;
}

export function generateMaze(cellsWide, cellsHigh, braid, rng) {
  const width = cellsWide * 2 + 1;
  const height = cellsHigh * 2 + 1;
  const walls = new Uint8Array(width * height).fill(1);
  const at = (x, y) => y * width + x;
  const visited = new Uint8Array(cellsWide * cellsHigh);
  const stack = [{ cx: 0, cy: 0 }];
  visited[0] = 1;
  walls[at(1, 1)] = 0;
  while (stack.length > 0) {
    const cell = stack[stack.length - 1];
    const options = shuffleWith(rng, DIRS).filter((d) => {
      const nx = cell.cx + d.x;
      const ny = cell.cy + d.y;
      return nx >= 0 && ny >= 0 && nx < cellsWide && ny < cellsHigh && !visited[ny * cellsWide + nx];
    });
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const dir = options[0];
    const nx = cell.cx + dir.x;
    const ny = cell.cy + dir.y;
    walls[at(cell.cx * 2 + 1 + dir.x, cell.cy * 2 + 1 + dir.y)] = 0;
    walls[at(nx * 2 + 1, ny * 2 + 1)] = 0;
    visited[ny * cellsWide + nx] = 1;
    stack.push({ cx: nx, cy: ny });
  }
  // Braid: open some walls between two floor tiles to create loops and shortcuts.
  const candidates = [];
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      if (!walls[at(x, y)]) continue;
      const horizontal = !walls[at(x - 1, y)] && !walls[at(x + 1, y)];
      const vertical = !walls[at(x, y - 1)] && !walls[at(x, y + 1)];
      if (horizontal !== vertical) candidates.push({ x, y });
    }
  }
  const openings = Math.floor(candidates.length * braid);
  for (const spot of shuffleWith(rng, candidates).slice(0, openings)) {
    walls[at(spot.x, spot.y)] = 0;
  }
  return { width, height, walls };
}

export function isFloor(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.width && y < maze.height && maze.walls[y * maze.width + x] === 0;
}

export function floorNeighbours(maze, x, y) {
  return DIRS
    .map((d) => ({ x: x + d.x, y: y + d.y }))
    .filter((p) => isFloor(maze, p.x, p.y));
}

/** Breadth-first distances from a tile; -1 where unreachable. */
export function distanceField(maze, fromX, fromY) {
  const dist = new Int32Array(maze.width * maze.height).fill(-1);
  const queue = [{ x: fromX, y: fromY }];
  dist[fromY * maze.width + fromX] = 0;
  for (let head = 0; head < queue.length; head += 1) {
    const cur = queue[head];
    for (const next of floorNeighbours(maze, cur.x, cur.y)) {
      const i = next.y * maze.width + next.x;
      if (dist[i] === -1) {
        dist[i] = dist[cur.y * maze.width + cur.x] + 1;
        queue.push(next);
      }
    }
  }
  return dist;
}

/** Shortest floor path from one tile to another, inclusive of both ends, or null. */
export function findPath(maze, fromX, fromY, toX, toY, passable = null) {
  if (!isFloor(maze, toX, toY)) return null;
  const prev = new Map();
  const seen = new Set([tileKey(fromX, fromY)]);
  const queue = [{ x: fromX, y: fromY }];
  for (let head = 0; head < queue.length; head += 1) {
    const cur = queue[head];
    if (cur.x === toX && cur.y === toY) break;
    for (const next of floorNeighbours(maze, cur.x, cur.y)) {
      const key = tileKey(next.x, next.y);
      if (seen.has(key)) continue;
      if (passable && !passable(next.x, next.y)) continue;
      seen.add(key);
      prev.set(key, cur);
      queue.push(next);
    }
  }
  if (!seen.has(tileKey(toX, toY))) return null;
  const path = [];
  let cur = { x: toX, y: toY };
  while (cur) {
    path.push(cur);
    cur = prev.get(tileKey(cur.x, cur.y));
  }
  return path.reverse();
}

export function deadEnds(maze) {
  const ends = [];
  for (let y = 1; y < maze.height - 1; y += 1) {
    for (let x = 1; x < maze.width - 1; x += 1) {
      if (isFloor(maze, x, y) && floorNeighbours(maze, x, y).length === 1) ends.push({ x, y });
    }
  }
  return ends;
}
