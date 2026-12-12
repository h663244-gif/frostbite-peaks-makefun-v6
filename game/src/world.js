// World rules for Frostbite Peaks: sliding, warmth, campfires,
// crystals, blizzard gusts, hints and winning.
// One job: the state of a run and what each move does to it.
import { LEVELS, TUNING } from './config.js';
import { generatePeak, slidePathCells, slideStop, findSlideRoute } from './peaks.js';
import { makeRng, shuffleInPlace } from './rng.js';

export function makeWorld(levelIndex) {
  const level = LEVELS[levelIndex];
  const peak = generatePeak(level.cols, level.rows, level.seed, level.rockChance);
  const rng = makeRng(level.seed + 4242);
  const world = {
    levelIndex,
    level,
    grid: peak.grid,
    cols: level.cols,
    rows: level.rows,
    start: { ...peak.start },
    exit: { ...peak.exit },
    player: { ...peak.start },
    checkpoint: { ...peak.start },
    moves: 0,
    slides: 0,
    crystals: [],
    campfires: [],
    collected: 0,
    warmth: TUNING.warmthMax,
    chillCount: 0,
    penaltySeconds: 0,
    hintSeconds: 0,
    elapsedMs: 0,
    started: false,
    startStamp: 0,
    won: false,
    winMs: 0,
    paused: false,
    blizzard: false,
    blizzardUntil: 0,
    nextBlizzardAt: TUNING.blizzardCycleSeconds * 1000,
    explored: [],
    slideAnim: null,
    trail: [],
    message: 'Slide with arrow keys. Reach the golden summit flag.',
    messageUntil: 0,
    hintRoute: null,
    hintUntil: 0,
    now: 0,
    totalLevels: LEVELS.length,
  };
  world.explored = Array.from({ length: level.rows }, () => new Array(level.cols).fill(false));
  placeFeatures(world, rng);
  revealAround(world, world.player.x, world.player.y);
  return world;
}

function reachableStops(world) {
  const stops = new Set();
  const queue = [{ ...world.start }];
  const seen = new Set([world.start.x + ',' + world.start.y]);
  const dirs = [
    { dx: 0, dy: -1 },
    { dx: 0, dy: 1 },
    { dx: -1, dy: 0 },
    { dx: 1, dy: 0 },
  ];
  while (queue.length > 0) {
    const cell = queue.shift();
    stops.add(cell.x + ',' + cell.y);
    for (const dir of dirs) {
      const stop = slideStop(world.grid, cell.x, cell.y, dir.dx, dir.dy);
      const k = stop.x + ',' + stop.y;
      if (!seen.has(k)) {
        seen.add(k);
        queue.push(stop);
      }
    }
  }
  return [...stops].map((s) => {
    const parts = s.split(',');
    return { x: Number(parts[0]), y: Number(parts[1]) };
  });
}

function placeFeatures(world, rng) {
  const stops = reachableStops(world);
  const usable = stops.filter((c) => !(c.x === world.start.x && c.y === world.start.y) && !(c.x === world.exit.x && c.y === world.exit.y));
  shuffleInPlace(usable, rng);
  // Crystals sit on slide stops, so every one is collectible by sliding.
  for (let i = 0; i < world.level.crystals && i < usable.length; i += 1) {
    world.crystals.push({ ...usable[i], taken: false });
  }
  const rest = usable.slice(world.level.crystals);
  // Campfires sit part-way along the slide route, as real checkpoints.
  const route = findSlideRoute(world.grid, world.start, world.exit);
  let cursor = { ...world.start };
  const routeStops = [{ ...cursor }];
  for (const dir of route) {
    cursor = slideStop(world.grid, cursor.x, cursor.y, dir.dx, dir.dy);
    routeStops.push({ ...cursor });
  }
  const fireSpots = [];
  for (let i = 1; i < routeStops.length - 1; i += 1) {
    if (i % 2 === 0) fireSpots.push(routeStops[i]);
  }
  for (const spot of fireSpots) {
    if (world.campfires.length >= world.level.campfires) break;
    if (world.crystals.some((c) => c.x === spot.x && c.y === spot.y)) continue;
    world.campfires.push({ ...spot, lit: true });
  }
  for (const spot of rest) {
    if (world.campfires.length >= world.level.campfires) break;
    if (world.crystals.some((c) => c.x === spot.x && c.y === spot.y)) continue;
    if (world.campfires.some((c) => c.x === spot.x && c.y === spot.y)) continue;
    world.campfires.push({ ...spot, lit: true });
  }
}

export function revealAround(world, x, y) {
  const r = 2;
  for (let dy = -r; dy <= r; dy += 1) {
    for (let dx = -r; dx <= r; dx += 1) {
      if (Math.abs(dx) + Math.abs(dy) > 3) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (ny >= 0 && ny < world.rows && nx >= 0 && nx < world.cols) world.explored[ny][nx] = true;
    }
  }
}

export function exploredPercent(world) {
  let open = 0;
  let seen = 0;
  for (let y = 0; y < world.rows; y += 1) {
    for (let x = 0; x < world.cols; x += 1) {
      if (world.grid[y][x] === 1) {
        open += 1;
        if (world.explored[y][x]) seen += 1;
      }
    }
  }
  return open === 0 ? 0 : Math.round((seen / open) * 100);
}

export function runTimeMs(world, now) {
  if (!world.started) return 0;
  if (world.won) return world.winMs;
  return Math.max(0, now - world.startStamp) + (world.penaltySeconds + world.hintSeconds) * 1000;
}

export function startRun(world, now) {
  if (world.started) return;
  world.started = true;
  world.startStamp = now;
}

export function slidePlayer(world, dx, dy, now) {
  if (world.won || world.paused) return { moved: false, reason: 'held' };
  startRun(world, now);
  const { stop, cells } = slidePathCells(world.grid, world.player, dx, dy);
  if (stop.x === world.player.x && stop.y === world.player.y) {
    world.message = 'Rock ahead — that slide goes nowhere.';
    world.messageUntil = now + 1400;
    return { moved: false, reason: 'blocked' };
  }
  const from = { ...world.player };
  world.player = { ...stop };
  world.moves += 1;
  world.slides += 1;
  world.warmth = Math.max(0, world.warmth - TUNING.warmthPerSlide);
  for (const cell of cells) {
    world.explored[cell.y][cell.x] = true;
    world.trail.push({ ...cell, at: now });
  }
  revealAround(world, stop.x, stop.y);
  const distance = cells.length;
  const ms = Math.min(TUNING.slideMsMax, Math.max(TUNING.slideMsMin, distance * TUNING.slideMsPerCell));
  world.slideAnim = { from, to: { ...stop }, start: now, ms, dx, dy };
  let crystalTaken = false;
  for (const crystal of world.crystals) {
    if (!crystal.taken && crystal.x === stop.x && crystal.y === stop.y) {
      crystal.taken = true;
      world.collected += 1;
      crystalTaken = true;
    }
  }
  // Crystals on the path are scooped up as the climber slides past.
  for (const cell of cells) {
    for (const crystal of world.crystals) {
      if (!crystal.taken && crystal.x === cell.x && crystal.y === cell.y) {
        crystal.taken = true;
        world.collected += 1;
        crystalTaken = true;
      }
    }
  }
  let campfireHit = false;
  for (const fire of world.campfires) {
    const onPath = cells.some((c) => c.x === fire.x && c.y === fire.y);
    if (onPath || (fire.x === stop.x && fire.y === stop.y)) {
      campfireHit = true;
      world.checkpoint = { ...fire };
      world.warmth = TUNING.warmthCampfire;
    }
  }
  if (stop.x === world.exit.x && stop.y === world.exit.y) {
    world.won = true;
    world.winMs = runTimeMs(world, now);
    world.message = 'Summit reached!';
    return { moved: true, reason: 'win', crystalTaken, campfireHit };
  }
  if (campfireHit) {
    world.message = 'Campfire! Warmth restored — checkpoint saved.';
    world.messageUntil = now + 2200;
  } else if (crystalTaken) {
    world.message = 'Snow crystal collected.';
    world.messageUntil = now + 1400;
  }
  return { moved: true, reason: 'slide', crystalTaken, campfireHit };
}

export function applyFrostbite(world, now) {
  world.chillCount += 1;
  world.penaltySeconds += TUNING.frostbitePenaltySeconds;
  world.player = { ...world.checkpoint };
  world.warmth = TUNING.warmthRespawn;
  world.slideAnim = null;
  world.message = 'Frostbite! Back to the last campfire (+15s).';
  world.messageUntil = now + 2600;
  revealAround(world, world.player.x, world.player.y);
}

export function tickWorld(world, now) {
  world.now = now;
  if (!world.started || world.won || world.paused) return;
  const elapsed = now - world.startStamp;
  world.elapsedMs = elapsed + (world.penaltySeconds + world.hintSeconds) * 1000;
  // Blizzard gusts arrive on a cycle and cut visibility and warmth.
  if (!world.blizzard && elapsed >= world.nextBlizzardAt) {
    world.blizzard = true;
    world.blizzardUntil = now + TUNING.blizzardLengthSeconds * 1000;
    world.message = 'Blizzard gust! Visibility drops — keep sliding.';
    world.messageUntil = now + 2200;
  }
  if (world.blizzard && now >= world.blizzardUntil) {
    world.blizzard = false;
    world.nextBlizzardAt = elapsed + TUNING.blizzardCycleSeconds * 1000;
  }
  const drain = (world.blizzard ? TUNING.warmthDrainBlizzard : TUNING.warmthDrainPerSecond) / 1000;
  const prev = world.warmth;
  world.warmth = Math.max(0, world.warmth - drain * 16.7);
  if (prev > 0 && world.warmth === 0) applyFrostbite(world, now);
  if (world.slideAnim && now - world.slideAnim.start >= world.slideAnim.ms) world.slideAnim = null;
  if (world.messageUntil && now > world.messageUntil) world.message = '';
  if (world.hintUntil && now > world.hintUntil) world.hintRoute = null;
}

export function requestHint(world, now) {
  if (world.won || world.paused) return null;
  startRun(world, now);
  const route = findSlideRoute(world.grid, world.player, world.exit);
  if (route.length === 0) return null;
  world.hintRoute = route;
  world.hintUntil = now + 5000;
  world.hintSeconds += TUNING.hintPenaltySeconds;
  world.message = 'Hint shown for 5 seconds (+6s). Follow the gold arrows.';
  world.messageUntil = now + 2200;
  return route;
}

export function slideRouteTo(world, target) {
  return findSlideRoute(world.grid, world.player, target);
}

export function formatTime(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0');
}
