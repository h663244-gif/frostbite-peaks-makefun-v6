// Input for Frostbite Peaks: keyboard slides, click-to-slide,
// buttons and the queued slide chain a click sets off.
// One job: turn keys and clicks into slide calls on the world.
import { slidePlayer, slideRouteTo, requestHint } from './world.js';
import { soundSlide, soundBump, soundCrystal, soundCampfire, soundClick, soundWin } from './audio.js';

const KEY_DIRS = {
  ArrowUp: { dx: 0, dy: -1 },
  ArrowDown: { dx: 0, dy: 1 },
  ArrowLeft: { dx: -1, dy: 0 },
  ArrowRight: { dx: 1, dy: 0 },
  w: { dx: 0, dy: -1 },
  W: { dx: 0, dy: -1 },
  s: { dx: 0, dy: 1 },
  S: { dx: 0, dy: 1 },
  a: { dx: -1, dy: 0 },
  A: { dx: -1, dy: 0 },
  d: { dx: 1, dy: 0 },
  D: { dx: 1, dy: 0 },
};

export function installInput(deps) {
  const { canvas, getWorld, onSlide, onWin, onHint, onRestart, onNewPeak, onPause, getPaused } = deps;
  let clickQueue = [];
  let clickTimer = 0;

  function doSlide(dir, now) {
    const world = getWorld();
    if (!world || world.won) return;
    const result = slidePlayer(world, dir.dx, dir.dy, now);
    if (!result.moved) {
      soundBump();
      return;
    }
    soundSlide();
    if (result.crystalTaken) soundCrystal();
    if (result.campfireHit) soundCampfire();
    onSlide(result);
    if (world.won) {
      soundWin();
      onWin();
    }
  }

  function pumpClickQueue(now) {
    if (clickQueue.length === 0) return;
    const world = getWorld();
    if (!world || world.won || world.slideAnim) return;
    if (now < clickTimer) return;
    const dir = clickQueue.shift();
    doSlide(dir, now);
    clickTimer = now + 180;
  }

  function onKey(event) {
    const world = getWorld();
    if (!world) return;
    if (event.key === 'r' || event.key === 'R') {
      soundClick();
      onRestart();
      return;
    }
    if (event.key === 'n' || event.key === 'N') {
      soundClick();
      onNewPeak();
      return;
    }
    if (event.key === 'h' || event.key === 'H') {
      const route = requestHint(world, performance.now());
      if (route) onHint();
      return;
    }
    if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') {
      onPause();
      return;
    }
    const dir = KEY_DIRS[event.key];
    if (!dir) return;
    if (event.key.startsWith('Arrow')) event.preventDefault();
    clickQueue = [];
    doSlide(dir, performance.now());
  }

  function onCanvasClick(event) {
    const world = getWorld();
    if (!world || world.won || getPaused()) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const px = (event.clientX - rect.left) * scaleX;
    const py = (event.clientY - rect.top) * scaleY;
    const cell = canvas.width / world.cols;
    const target = { x: Math.floor(px / cell), y: Math.floor(py / cell) };
    if (target.x < 0 || target.y < 0 || target.x >= world.cols || target.y >= world.rows) return;
    if (world.grid[target.y][target.x] !== 1) return;
    const route = slideRouteTo(world, target);
    if (route.length === 0) {
      world.message = 'No slide route to that ice — try another square.';
      world.messageUntil = performance.now() + 1600;
      return;
    }
    soundClick();
    clickQueue = route;
    clickTimer = 0;
  }

  window.addEventListener('keydown', onKey);
  canvas.addEventListener('click', onCanvasClick);

  return {
    pump(now) {
      pumpClickQueue(now);
    },
    clearQueue() {
      clickQueue = [];
    },
  };
}
