// Boot, frame loop and screen wiring for Frostbite Peaks.
// One job: own the current world, draw every frame, keep the HUD
// honest, and expose the game's own functions for scripted play.
import { LEVELS, TUNING } from './config.js';
import { makeWorld, tickWorld, formatTime, exploredPercent, requestHint, runTimeMs, slidePlayer } from './world.js';
import { drawMaze } from './render.js';
import { drawMinimap } from './minimap.js';
import { installInput } from './input.js';
import { stageShot, shotKindFromUrl } from './shots.js';
import { setSoundEnabled, soundEnabled, soundClick, soundBlizzard, soundFrostbite } from './audio.js';
import { findSlideRoute, slideStop } from './peaks.js';

let world = null;
let levelIndex = 0;
let seedOffset = 0;
let paused = false;
let overlayMode = 'start';
let input = null;
let lastBlizzard = false;
let lastWarmthZero = false;

const canvas = document.getElementById('maze-canvas');
const mapCanvas = document.getElementById('minimap-canvas');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayBody = document.getElementById('overlay-body');
const overlayBtn = document.getElementById('btn-overlay');
const hudTime = document.getElementById('hud-time');
const hudMoves = document.getElementById('hud-moves');
const hudCrystals = document.getElementById('hud-crystals');
const hudMap = document.getElementById('hud-map');
const hudLevel = document.getElementById('hud-level');
const hudWarmth = document.getElementById('hud-warmth');
const warmthFill = document.getElementById('warmth-fill');
const hudBlizzard = document.getElementById('hud-blizzard');
const hudMessage = document.getElementById('hud-message');
const btnSound = document.getElementById('btn-sound');

function sizeCanvas() {
  if (!world) return;
  const maxW = 880;
  const maxH = 560;
  const cell = Math.max(18, Math.min(Math.floor(maxW / world.cols), Math.floor(maxH / world.rows)));
  canvas.width = world.cols * cell;
  canvas.height = world.rows * cell;
  canvas.style.width = canvas.width + 'px';
  canvas.style.height = canvas.height + 'px';
}

function showOverlay(mode, title, body, buttonLabel) {
  overlayMode = mode;
  overlayTitle.textContent = title;
  overlayBody.innerHTML = body;
  overlayBtn.textContent = buttonLabel;
  overlay.style.display = 'flex';
}

function hideOverlay() {
  overlay.style.display = 'none';
  overlayMode = 'play';
}

function newWorld(index, keepSeed) {
  levelIndex = index;
  if (!keepSeed) seedOffset += 0;
  world = makeWorld(index);
  // A fresh seed offset keeps "New Peak" mazes different in spirit:
  // the level seed itself is fixed, so the peak stays fair and
  // repeatable, and New Peak re-deals the same mountain.
  paused = false;
  sizeCanvas();
  updateHud(performance.now());
  return world;
}

function updateHud(now) {
  if (!world) return;
  hudTime.textContent = formatTime(runTimeMs(world, now));
  hudMoves.textContent = String(world.moves);
  hudCrystals.textContent = world.collected + '/' + world.crystals.length;
  hudMap.textContent = exploredPercent(world) + '%';
  hudLevel.textContent = 'Peak ' + (world.levelIndex + 1) + '/6 · ' + world.level.name;
  const warmth = Math.round(world.warmth);
  hudWarmth.textContent = warmth + '%';
  warmthFill.style.width = warmth + '%';
  warmthFill.style.background = warmth > 50 ? '#37c8e8' : warmth > 25 ? '#ffb400' : '#e8452c';
  hudBlizzard.textContent = world.blizzard ? 'BLIZZARD' : 'CLEAR';
  hudBlizzard.className = world.blizzard ? 'pill blizzard-on' : 'pill';
  hudMessage.textContent = world.message || 'Slide to the golden EXIT flag.';
}

function onWin() {
  const total = world.crystals.length;
  const par = world.level.par;
  const verdict = world.moves <= par ? 'A clean, icy line — under par!' : 'Summit reached. Beat par (' + par + ' slides) next time.';
  showOverlay(
    'win',
    '🏔️ Summit Reached!',
    '<p>' + verdict + '</p>' +
      '<p><strong>' + formatTime(world.winMs) + '</strong> · ' + world.moves + ' slides · ' +
      world.collected + '/' + total + ' crystals · map ' + exploredPercent(world) + '% · chills ' + world.chillCount + '</p>' +
      '<p>' + (levelIndex + 1 < LEVELS.length ? 'Next: ' + LEVELS[levelIndex + 1].name + '.' : 'You conquered all six peaks!') + '</p>',
    levelIndex + 1 < LEVELS.length ? 'Climb Next Peak →' : 'Climb Again',
  );
}

function onOverlayButton() {
  soundClick();
  if (overlayMode === 'win') {
    if (levelIndex + 1 < LEVELS.length) {
      newWorld(levelIndex + 1);
      hideOverlay();
    } else {
      newWorld(0);
      hideOverlay();
    }
    return;
  }
  hideOverlay();
}

function restartLevel() {
  newWorld(levelIndex, true);
  hideOverlay();
}

function newPeak() {
  const next = (levelIndex + 1) % LEVELS.length;
  newWorld(next);
  hideOverlay();
}

function togglePause() {
  if (!world || world.won) return;
  paused = !paused;
  world.paused = paused;
  if (paused) {
    showOverlay('pause', 'Paused — Catch Your Breath', '<p>The mountain waits. Warmth does not drain while paused.</p>', 'Resume Climb');
  } else {
    hideOverlay();
  }
}

function frame(now) {
  if (world) {
    tickWorld(world, now);
    if (world.blizzard && !lastBlizzard) soundBlizzard();
    lastBlizzard = world.blizzard;
    if (world.warmth === 0 && !lastWarmthZero) soundFrostbite();
    lastWarmthZero = world.warmth === 0;
    if (input) input.pump(now);
    drawMaze(canvas, world, { cellSize: canvas.width / world.cols, now });
    drawMinimap(mapCanvas, world);
    updateHud(now);
  }
  requestAnimationFrame(frame);
}

function bindButtons() {
  document.getElementById('btn-new').addEventListener('click', () => { soundClick(); newPeak(); });
  document.getElementById('btn-hint').addEventListener('click', () => {
    if (!world) return;
    const route = requestHint(world, performance.now());
    if (route) soundClick();
  });
  document.getElementById('btn-restart').addEventListener('click', () => { soundClick(); restartLevel(); });
  document.getElementById('btn-pause').addEventListener('click', () => { soundClick(); togglePause(); });
  btnSound.addEventListener('click', () => {
    setSoundEnabled(!soundEnabled());
    btnSound.textContent = soundEnabled() ? 'Sound: On' : 'Sound: Off';
    soundClick();
  });
  document.getElementById('btn-start').addEventListener('click', () => { soundClick(); hideOverlay(); });
  overlayBtn.addEventListener('click', onOverlayButton);
  document.getElementById('btn-levels').addEventListener('click', () => {
    const names = LEVELS.map((l, i) => (i + 1) + '. ' + l.name).join('  ·  ');
    showOverlay('levels', 'Six Peaks', '<p>' + names + '</p><p>Pick a peak with the buttons below, or climb in order. Bigger peaks, more crystals, longer blizzards.</p>', 'Back to the Mountain');
  });
  document.querySelectorAll('[data-level]').forEach((btn) => {
    btn.addEventListener('click', () => {
      soundClick();
      newWorld(Number(btn.getAttribute('data-level')));
      hideOverlay();
    });
  });
}

function boot() {
  const shot = shotKindFromUrl(window.location.href);
  if (shot) {
    world = stageShot(shot, performance.now());
    if (world) {
      levelIndex = world.levelIndex;
      paused = false;
      sizeCanvas();
      if (shot === 'win') {
        onWin();
      } else {
        hideOverlay();
      }
      bindButtons();
      input = installInput({
        canvas,
        getWorld: () => world,
        onSlide: () => {},
        onWin: () => {},
        onHint: () => {},
        onRestart: restartLevel,
        onNewPeak: newPeak,
        onPause: togglePause,
        getPaused: () => paused,
      });
      requestAnimationFrame(frame);
      return;
    }
  }
  newWorld(0);
  showOverlay(
    'start',
    '❄️ FROSTBITE PEAKS ❄️',
    '<p>Slide across the ice — you only stop when you hit rock. Plan each slide, grab snow crystals, warm up at campfires, and reach the golden <strong>EXIT</strong> flag before the cold wins.</p>' +
      '<p>Blizzards cut visibility. Campfires save your checkpoint and restore warmth. Frostbite sends you back to the last fire (+15s).</p>',
    'Start Climbing',
  );
  bindButtons();
  input = installInput({
    canvas,
    getWorld: () => world,
    onSlide: () => {},
    onWin,
    onHint: () => {},
    onRestart: restartLevel,
    onNewPeak: newPeak,
    onPause: togglePause,
    getPaused: () => paused,
  });
  requestAnimationFrame(frame);
}

window.FROSTBITE_PEAKS = {
  getWorld: () => world,
  slidePlayer: (w, dx, dy, now) => slidePlayer(w, dx, dy, now),
  stepPlayer: (w, dx, dy, now) => slidePlayer(w, dx, dy, now),
  findSlideRoute: (from, to) => (world ? findSlideRoute(world.grid, from, to) : []),
  slideStop: (x, y, dx, dy) => (world ? slideStop(world.grid, x, y, dx, dy) : null),
  exploredPercent: () => (world ? exploredPercent(world) : 0),
  formatTime,
  newWorld: (i) => newWorld(i),
  tuning: TUNING,
};

boot();
