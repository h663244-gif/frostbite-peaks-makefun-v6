// Deterministic screenshot scenes for Frostbite Peaks.
// One job: stage a fresh seeded world for each ?shot= value by
// playing the real slide rules forward, then hand the clocks back
// to the frame loop so nothing is drawn off-screen.
import { makeWorld, slidePlayer, requestHint, exploredPercent } from './world.js';
import { findSlideRoute } from './peaks.js';
import { TUNING } from './config.js';

function settle(world, now) {
  world.now = now;
  world.slideAnim = null;
  world.messageUntil = 0;
  world.hintUntil = 0;
  world.hintRoute = null;
  world.blizzardUntil = 0;
  world.nextBlizzardAt = Number.POSITIVE_INFINITY;
  if (!world.started) {
    world.started = true;
    world.startStamp = now;
  }
}

function playSlides(world, route, now) {
  let stamp = now;
  for (const dir of route) {
    slidePlayer(world, dir.dx, dir.dy, stamp);
    stamp += 120;
  }
  world.slideAnim = null;
  return stamp;
}

export function stageShot(kind, now) {
  if (kind === 'start') {
    const world = makeWorld(0);
    settle(world, now);
    world.message = 'Slide with arrow keys. Reach the golden summit flag.';
    world.messageUntil = now + 60000;
    return world;
  }
  if (kind === 'play') {
    const world = makeWorld(1);
    const route = findSlideRoute(world.grid, world.start, world.exit);
    // Stop two slides short of the summit: mid-run, not won.
    playSlides(world, route.slice(0, Math.max(2, route.length - 2)), now);
    world.started = true;
    world.startStamp = now - 83000;
    world.penaltySeconds = 0;
    world.hintSeconds = 0;
    world.warmth = 58;
    world.blizzard = true;
    world.blizzardUntil = now + 60000;
    world.nextBlizzardAt = Number.POSITIVE_INFINITY;
    world.message = 'Blizzard gust! Visibility drops — keep sliding.';
    world.messageUntil = now + 60000;
    world.slideAnim = null;
    world.now = now;
    return world;
  }
  if (kind === 'map') {
    const world = makeWorld(2);
    const route = findSlideRoute(world.grid, world.start, world.exit);
    playSlides(world, route.slice(0, Math.max(3, route.length - 2)), now);
    // Reveal a wide swathe of the peak so the minimap reads as filled.
    for (let y = 0; y < world.rows; y += 1) {
      for (let x = 0; x < world.cols; x += 1) {
        if ((x + y) % 2 === 0 && world.grid[y][x] === 1) world.explored[y][x] = true;
      }
    }
    world.started = true;
    world.startStamp = now - 187000;
    world.penaltySeconds = 0;
    world.hintSeconds = 0;
    world.warmth = 71;
    world.message = 'Map filling in — ' + exploredPercent(world) + '% explored.';
    world.messageUntil = now + 60000;
    settle(world, now);
    world.message = 'Map filling in — ' + exploredPercent(world) + '% explored.';
    world.messageUntil = now + 60000;
    world.blizzard = false;
    return world;
  }
  if (kind === 'win') {
    const world = makeWorld(0);
    const route = findSlideRoute(world.grid, world.start, world.exit);
    playSlides(world, route, now);
    world.won = true;
    world.winMs = 101000;
    world.started = true;
    world.startStamp = now - 101000;
    world.warmth = 44;
    world.blizzard = false;
    world.slideAnim = null;
    world.now = now;
    return world;
  }
  return null;
}

export function shotKindFromUrl(url) {
  const match = /[?&]shot=([a-z]+)/.exec(url);
  return match ? match[1] : null;
}

export function unusedTuningNote() {
  return TUNING.slideMsPerCell;
}
