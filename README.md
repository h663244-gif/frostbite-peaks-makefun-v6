[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/h663244-gif/frostbite-peaks-makefun-v6/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/h663244-gif/frostbite-peaks-makefun-v6/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

# Frostbite Peaks

Slide across frozen mountain mazes. Ice physics: you slide in a straight
line until rock stops you, so every move is a commitment. Grab snow
crystals, warm up at campfires that save your checkpoint, survive
blizzard gusts that cut visibility and drain warmth, and reach the
golden summit flag marked EXIT before frostbite sends you back.

## How to play

- The maze is fully visible on the main canvas. The glowing golden flag
  marked EXIT is the way out.
- The live map in the right-hand panel starts dark and fills in only
  where you have explored (fog of war). The summit flag glows on the map
  once you have glimpsed it.
- Your run is timed and counted from your first slide: time, slides,
  crystals, warmth and map percentage are always visible in the top bar.
- Sliding costs warmth. Campfires restore warmth to full and save your
  checkpoint. If warmth reaches zero you suffer frostbite: back to the
  last campfire, +15 seconds.
- Blizzard gusts arrive on a cycle, cut visibility and drain warmth
  faster. A wrong slide costs warmth and time; dead ends are felt at
  once because the slide runs long and ends against rock.
- The Hint button shows the slide route in gold for 5 seconds (+6s).
- Levels get harder for a reason: bigger peaks, more crystals, more
  campfires to find, and longer routes under par.

## Controls

- Arrow keys or WASD: slide in that direction (until rock).
- Click any reachable ice square: the climber slides the shortest slide
  route there, one slide at a time.
- R: restart the level. N: next peak. H: hint. P: pause.
- Buttons: Next Peak, Hint, Restart, Pause, Sound on/off, All Peaks,
  Start / Resume, and one button per peak.

## Features

- 6 seeded peaks, increasing size (11×11 to 21×21), each proven
  slide-solvable from base camp to summit.
- Ice-slide momentum movement, warmth meter, campfire checkpoints,
  snow crystals, periodic blizzard gusts with reduced visibility.
- Fog-of-war minimap, HUD timer / slide / crystal / warmth / map
  counters, click-to-slide routing, dead-end and frostbite feedback.
- WebAudio oscillator sounds only — no audio files, no network requests.
- Deterministic screenshot scenes via `?shot=start|play|map|win`.

## How to run

Serve `game/` with any static server and open `index.html` in desktop
Chrome, for example:

```
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080/ in the browser. No build step.

## How the screenshots were taken

Each screenshot is a real render of this game's own code in headless
Chrome at 1280×720, driven over the Chrome DevTools Protocol by a capture
script that loads `game/index.html?shot=...` for each scene, waits for the
game to draw, and saves the viewport as a JPEG. The scenes stage a fresh
seeded world and play the real rules forward (scripted slides through the
same slide function real play uses), so each frame is what real play looks
like. No screenshot was edited or composited.

## How to run main.ts locally

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` there with the kit's `buildDossier` library.

## Structure

- `game/index.html` — page, layout, HUD, panels and buttons.
- `game/src/config.js` — levels, palette and tuning.
- `game/src/rng.js` — seeded random numbers.
- `game/src/peaks.js` — rock-lattice maze generation and the slide graph.
- `game/src/world.js` — rules: sliding, warmth, campfires, crystals, blizzard, hints.
- `game/src/input.js` — keyboard, click-to-slide and buttons.
- `game/src/render.js` — main maze canvas drawing.
- `game/src/minimap.js` — fog-of-war map drawing.
- `game/src/audio.js` — WebAudio oscillator sounds.
- `game/src/shots.js` — deterministic `?shot=` scenes.
- `game/src/main.js` — boot, game loop and screen wiring.
- `main.ts` — hand-in program: copies the game and screenshots, writes the dossier.
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged.
