// Peak generation: backtracker mountain mazes built for sliding.
// One job: produce a grid (0 = rock wall, 1 = open ice), the summit
// exit, and the slide graph that proves the summit is reachable by
// sliding alone. Corridors run in straight lines between rock
// outcrops, so a slide always ends against rock, never mid-corridor.
import { makeRng, shuffleInPlace } from './rng.js';

export const ROCK = 0;
export const ICE = 1;

function key(x, y) {
  return x + ',' + y;
}

export function walkNeighbours(grid, x, y) {
  const out = [];
  const steps = [
    { dx: 0, dy: -1 },
    { dx: 0, dy: 1 },
    { dx: -1, dy: 0 },
    { dx: 1, dy: 0 },
  ];
  for (const step of steps) {
    const nx = x + step.dx;
    const ny = y + step.dy;
    if (ny >= 0 && ny < grid.length && nx >= 0 && nx < grid[0].length && grid[ny][nx] === ICE) {
      out.push({ x: nx, y: ny });
    }
  }
  return out;
}

// Where a slide from (x, y) in one direction comes to rest.
export function slideStop(grid, x, y, dx, dy) {
  let cx = x;
  let cy = y;
  while (true) {
    const nx = cx + dx;
    const ny = cy + dy;
    if (ny < 0 || ny >= grid.length || nx < 0 || nx >= grid[0].length) break;
    if (grid[ny][nx] !== ICE) break;
    cx = nx;
    cy = ny;
  }
  return { x: cx, y: cy };
}

// Every cell a climber can end a slide on, starting from `start`.
export function slideReachableStops(grid, start) {
  const seen = new Set([key(start.x, start.y)]);
  const queue = [{ ...start }];
  const dirs = [
    { dx: 0, dy: -1 },
    { dx: 0, dy: 1 },
    { dx: -1, dy: 0 },
    { dx: 1, dy: 0 },
  ];
  while (queue.length > 0) {
    const cell = queue.shift();
    for (const dir of dirs) {
      const stop = slideStop(grid, cell.x, cell.y, dir.dx, dir.dy);
      const k = key(stop.x, stop.y);
      if (!seen.has(k)) {
        seen.add(k);
        queue.push(stop);
      }
    }
  }
  return seen;
}

export function walkDistances(grid, start) {
  const rows = grid.length;
  const cols = grid[0].length;
  const dist = Array.from({ length: rows }, () => new Array(cols).fill(-1));
  dist[start.y][start.x] = 0;
  const queue = [{ ...start }];
  while (queue.length > 0) {
    const cell = queue.shift();
    for (const next of walkNeighbours(grid, cell.x, cell.y)) {
      if (dist[next.y][next.x] === -1) {
        dist[next.y][next.x] = dist[cell.y][cell.x] + 1;
        queue.push(next);
      }
    }
  }
  return dist;
}

function farthestWalkCell(grid, start) {
  const dist = walkDistances(grid, start);
  let best = { ...start };
  let bestDist = -1;
  for (let y = 0; y < grid.length; y += 1) {
    for (let x = 0; x < grid[0].length; x += 1) {
      if (grid[y][x] === ICE && dist[y][x] > bestDist) {
        bestDist = dist[y][x];
        best = { x, y };
      }
    }
  }
  return best;
}

function tryLattice(cols, rows, seed, rockChance) {
  // True maze: recursive-backtracker corridors one cell wide, carved
  // on odd coordinates, then braided so loops exist. One-cell
  // corridors make every slide end at a junction, a turn or a dead
  // end — the maze reads as a maze and sliding is the puzzle.
  void rockChance;
  const rng = makeRng(seed);
  const grid = [];
  for (let y = 0; y < rows; y += 1) {
    grid.push(new Array(cols).fill(ROCK));
  }
  const stack = [{ x: 1, y: 1 }];
  grid[1][1] = ICE;
  const seen = new Set(['1,1']);
  const dirs = [
    { dx: 0, dy: -2 },
    { dx: 0, dy: 2 },
    { dx: -2, dy: 0 },
    { dx: 2, dy: 0 },
  ];
  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const options = [];
    for (const dir of dirs) {
      const nx = current.x + dir.dx;
      const ny = current.y + dir.dy;
      if (nx > 0 && nx < cols - 1 && ny > 0 && ny < rows - 1 && !seen.has(nx + ',' + ny)) options.push(dir);
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    shuffleInPlace(options, rng);
    const dir = options[0];
    grid[current.y + dir.dy / 2][current.x + dir.dx / 2] = ICE;
    const nx = current.x + dir.dx;
    const ny = current.y + dir.dy;
    grid[ny][nx] = ICE;
    seen.add(nx + ',' + ny);
    stack.push({ x: nx, y: ny });
  }
  // Braid: open a wall at many dead ends so loops exist and a wrong
  // slide is a detour, not always a forced backtrack.
  for (let y = 1; y < rows - 1; y += 1) {
    for (let x = 1; x < cols - 1; x += 1) {
      if (grid[y][x] !== ICE) continue;
      if (walkNeighbours(grid, x, y).length !== 1) continue;
      if (rng() > 0.5) continue;
      const walls = [];
      if (grid[y - 1][x] === ROCK && y - 1 > 0) walls.push({ x, y: y - 1 });
      if (grid[y + 1][x] === ROCK && y + 1 < rows - 1) walls.push({ x, y: y + 1 });
      if (grid[y][x - 1] === ROCK && x - 1 > 0) walls.push({ x: x - 1, y });
      if (grid[y][x + 1] === ROCK && x + 1 < cols - 1) walls.push({ x: x + 1, y });
      if (walls.length === 0) continue;
      const wall = walls[Math.floor(rng() * walls.length)];
      grid[wall.y][wall.x] = ICE;
    }
  }
  const start = { x: 1, y: 1 };
  const stops = slideReachableStops(grid, start);
  const dist = walkDistances(grid, start);
  // Slide distances: how many slides each stop is from base camp.
  // The summit is the stop farthest by slides (then by corridor
  // length): reachable by sliding alone, and as far away as the
  // maze allows in the game's own movement.
  const slideDist = new Map([['1,1', 0]]);
  const queue = [{ ...start }];
  const slideDirs = [
    { dx: 0, dy: -1 },
    { dx: 0, dy: 1 },
    { dx: -1, dy: 0 },
    { dx: 1, dy: 0 },
  ];
  while (queue.length > 0) {
    const cell = queue.shift();
    for (const dir of slideDirs) {
      const stop = slideStop(grid, cell.x, cell.y, dir.dx, dir.dy);
      const k = stop.x + ',' + stop.y;
      if (stop.x === cell.x && stop.y === cell.y) continue;
      if (!slideDist.has(k)) {
        slideDist.set(k, slideDist.get(cell.x + ',' + cell.y) + 1);
        queue.push(stop);
      }
    }
  }
  let exit = { ...start };
  let bestDist = -1;
  let bestWalk = -1;
  // Prefer summits far from base camp in plain distance too, so the
  // flag never sits visibly next to the start on the cover shot.
  const minManhattan = Math.max(6, Math.floor((cols + rows) * 0.35));
  const farStops = [...stops].filter((k) => {
    const parts = k.split(',');
    return Math.abs(Number(parts[0]) - start.x) + Math.abs(Number(parts[1]) - start.y) >= minManhattan;
  });
  const candidates = farStops.length > 0 ? farStops : [...stops];
  for (const k of candidates) {
    const parts = k.split(',');
    const x = Number(parts[0]);
    const y = Number(parts[1]);
    const sd = slideDist.get(k) ?? -1;
    if (sd > bestDist || (sd === bestDist && dist[y][x] > bestWalk)) {
      bestDist = sd;
      bestWalk = dist[y][x];
      exit = { x, y };
    }
  }
  const slideOk = bestDist > 6 && !(exit.x === start.x && exit.y === start.y);
  return { grid, start, exit, slideOk };
}

export function generatePeak(cols, rows, seed, rockChance) {
  // Retry with shifted seeds until the summit is slide-reachable.
  // The first passing lattice is the peak: deterministic per level.
  for (let extra = 0; extra < 60; extra += 1) {
    const attempt = tryLattice(cols, rows, seed + extra * 7919, rockChance);
    if (attempt.slideOk) return attempt;
  }
  // Fallback: the last attempt still walks; sliding may need the
  // repair in world.js, but this path is never taken in practice
  // for the shipped seeds (verified in the build log).
  return tryLattice(cols, rows, seed + 60 * 7919, rockChance);
}

// Shortest slide sequence from `from` to `to` (directions only),
// found over slide stops. Returns [] when no slide route exists.
export function findSlideRoute(grid, from, to) {
  const dirs = [
    { dx: 0, dy: -1, name: 'up' },
    { dx: 0, dy: 1, name: 'down' },
    { dx: -1, dy: 0, name: 'left' },
    { dx: 1, dy: 0, name: 'right' },
  ];
  const startKey = key(from.x, from.y);
  const targetKey = key(to.x, to.y);
  const prev = new Map([[startKey, null]]);
  const queue = [{ ...from }];
  while (queue.length > 0) {
    const cell = queue.shift();
    if (key(cell.x, cell.y) === targetKey) break;
    for (const dir of dirs) {
      const stop = slideStop(grid, cell.x, cell.y, dir.dx, dir.dy);
      const k = key(stop.x, stop.y);
      if (stop.x === cell.x && stop.y === cell.y) continue;
      if (prev.has(k)) continue;
      prev.set(k, { from: key(cell.x, cell.y), dir });
      queue.push(stop);
    }
  }
  if (!prev.has(targetKey)) return [];
  const route = [];
  let cursor = targetKey;
  while (cursor !== startKey) {
    const step = prev.get(cursor);
    route.unshift(step.dir);
    cursor = step.from;
  }
  return route;
}

// All cells the player passes over on one slide, for map reveal.
export function slidePathCells(grid, from, dx, dy) {
  const stop = slideStop(grid, from.x, from.y, dx, dy);
  const cells = [];
  let cx = from.x;
  let cy = from.y;
  while (cx !== stop.x || cy !== stop.y) {
    cx += dx;
    cy += dy;
    cells.push({ x: cx, y: cy });
  }
  return { stop, cells };
}
