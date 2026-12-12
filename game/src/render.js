// Main maze drawing for Frostbite Peaks.
// One job: paint the ice, rock, pines, crystals, campfires, summit
// exit, climber and blizzard weather on the maze canvas.
import { PALETTE } from './config.js';
import { ICE } from './peaks.js';

function cellCentre(cellSize, x, y) {
  return { cx: x * cellSize + cellSize / 2, cy: y * cellSize + cellSize / 2 };
}

export function drawMaze(canvas, world, view) {
  const ctx = canvas.getContext('2d');
  const cell = view.cellSize;
  const w = world.cols * cell;
  const h = world.rows * cell;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Ice floor with a faint checker and sparkle marks.
  for (let y = 0; y < world.rows; y += 1) {
    for (let x = 0; x < world.cols; x += 1) {
      if (world.grid[y][x] !== ICE) continue;
      ctx.fillStyle = (x + y) % 2 === 0 ? PALETTE.iceFloor : PALETTE.iceFloorAlt;
      ctx.fillRect(x * cell, y * cell, cell, cell);
      if ((x * 7 + y * 13) % 11 === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.fillRect(x * cell + cell * 0.3, y * cell + cell * 0.3, 2, 2);
      }
    }
  }

  // Rock walls: dark slate blocks with snow caps and pine trees.
  for (let y = 0; y < world.rows; y += 1) {
    for (let x = 0; x < world.cols; x += 1) {
      if (world.grid[y][x] === ICE) continue;
      const px = x * cell;
      const py = y * cell;
      ctx.fillStyle = PALETTE.rock;
      ctx.fillRect(px, py, cell, cell);
      ctx.fillStyle = PALETTE.rockTop;
      ctx.fillRect(px + 1, py + 1, cell - 2, Math.max(3, cell * 0.28));
      ctx.fillStyle = PALETTE.snowCap;
      ctx.fillRect(px + 1, py + 1, cell - 2, Math.max(2, cell * 0.14));
      if ((x * 5 + y * 3) % 7 === 0 && cell >= 22 && x > 0 && y > 0 && x < world.cols - 1 && y < world.rows - 1) {
        drawPine(ctx, px + cell / 2, py + cell * 0.78, cell * 0.42);
      }
    }
  }

  // Corridor grid lines, faint so the maze reads at a glance.
  ctx.strokeStyle = PALETTE.iceLine;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= world.cols; x += 1) {
    ctx.moveTo(x * cell + 0.5, 0);
    ctx.lineTo(x * cell + 0.5, h);
  }
  for (let y = 0; y <= world.rows; y += 1) {
    ctx.moveTo(0, y * cell + 0.5);
    ctx.lineTo(w, y * cell + 0.5);
  }
  ctx.stroke();

  drawTrail(ctx, world, cell);
  drawCrystals(ctx, world, cell);
  drawCampfires(ctx, world, cell);
  drawExit(ctx, world, cell, view.now);
  drawHint(ctx, world, cell);
  drawPlayer(ctx, world, cell, view.now);
  drawBlizzard(ctx, world, w, h, view.now);
}

function drawPine(ctx, cx, baseY, size) {
  ctx.fillStyle = PALETTE.pine;
  ctx.beginPath();
  ctx.moveTo(cx, baseY - size);
  ctx.lineTo(cx - size * 0.55, baseY);
  ctx.lineTo(cx + size * 0.55, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.pineDark;
  ctx.fillRect(cx - 1, baseY, 2, 3);
  ctx.fillStyle = PALETTE.snowCap;
  ctx.beginPath();
  ctx.moveTo(cx, baseY - size);
  ctx.lineTo(cx - size * 0.22, baseY - size * 0.55);
  ctx.lineTo(cx + size * 0.22, baseY - size * 0.55);
  ctx.closePath();
  ctx.fill();
}

function drawTrail(ctx, world, cell) {
  if (!world.trail || world.trail.length === 0) return;
  ctx.fillStyle = 'rgba(232,69,44,0.16)';
  for (const step of world.trail.slice(-160)) {
    ctx.fillRect(step.x * cell + cell * 0.32, step.y * cell + cell * 0.32, cell * 0.36, cell * 0.36);
  }
}

function drawCrystals(ctx, world, cell) {
  for (const crystal of world.crystals) {
    if (crystal.taken) continue;
    const { cx, cy } = cellCentre(cell, crystal.x, crystal.y);
    const r = cell * 0.26;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = PALETTE.crystal;
    ctx.fillRect(-r * 0.62, -r * 0.62, r * 1.24, r * 1.24);
    ctx.fillStyle = '#e8fbff';
    ctx.fillRect(-r * 0.28, -r * 0.28, r * 0.56, r * 0.56);
    ctx.restore();
  }
}

function drawCampfires(ctx, world, cell) {
  for (const fire of world.campfires) {
    const { cx, cy } = cellCentre(cell, fire.x, fire.y);
    ctx.fillStyle = 'rgba(255,122,26,0.28)';
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b4a2a';
    ctx.fillRect(cx - cell * 0.22, cy + cell * 0.1, cell * 0.44, cell * 0.12);
    ctx.fillStyle = PALETTE.campfire;
    ctx.beginPath();
    ctx.moveTo(cx, cy - cell * 0.3);
    ctx.quadraticCurveTo(cx + cell * 0.22, cy, cx, cy + cell * 0.16);
    ctx.quadraticCurveTo(cx - cell * 0.22, cy, cx, cy - cell * 0.3);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.09, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#16233a';
    ctx.font = 'bold ' + Math.max(9, Math.floor(cell * 0.28)) + 'px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FIRE', cx, cy + cell * 0.44);
  }
}

function drawExit(ctx, world, cell, now) {
  const { cx, cy } = cellCentre(cell, world.exit.x, world.exit.y);
  const pulse = 0.5 + 0.5 * Math.sin(now / 320);
  ctx.fillStyle = 'rgba(255,210,63,' + (0.28 + pulse * 0.22).toFixed(2) + ')';
  ctx.beginPath();
  ctx.arc(cx, cy, cell * 0.48, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.exitDoor;
  ctx.fillRect(cx - cell * 0.3, cy - cell * 0.08, cell * 0.6, cell * 0.36);
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(cx - cell * 0.04, cy - cell * 0.42, 3, cell * 0.5);
  ctx.fillStyle = PALETTE.exitGlow;
  ctx.beginPath();
  ctx.moveTo(cx - cell * 0.04, cy - cell * 0.42);
  ctx.lineTo(cx + cell * 0.3, cy - cell * 0.32);
  ctx.lineTo(cx - cell * 0.04, cy - cell * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#16233a';
  ctx.lineWidth = 3;
  ctx.font = 'bold ' + Math.max(10, Math.floor(cell * 0.3)) + 'px sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeText('EXIT', cx, cy + cell * 0.48);
  ctx.fillText('EXIT', cx, cy + cell * 0.48);
}

function drawHint(ctx, world, cell) {
  if (!world.hintRoute || world.hintRoute.length === 0) return;
  let cursor = { ...world.player };
  ctx.fillStyle = '#ffb400';
  ctx.strokeStyle = '#7a5200';
  ctx.lineWidth = 2;
  for (const dir of world.hintRoute) {
    const stop = { x: cursor.x, y: cursor.y };
    let nx = stop.x;
    let ny = stop.y;
    while (true) {
      const tx = nx + dir.dx;
      const ty = ny + dir.dy;
      if (ty < 0 || ty >= world.rows || tx < 0 || tx >= world.cols || world.grid[ty][tx] !== ICE) break;
      nx = tx;
      ny = ty;
    }
    const a = cellCentre(cell, cursor.x, cursor.y);
    const b = cellCentre(cell, nx, ny);
    ctx.beginPath();
    ctx.moveTo(a.cx, a.cy);
    ctx.lineTo(b.cx, b.cy);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(b.cx, b.cy, cell * 0.16, 0, Math.PI * 2);
    ctx.fill();
    cursor = { x: nx, y: ny };
  }
}

function drawPlayer(ctx, world, cell, now) {
  let px = world.player.x;
  let py = world.player.y;
  if (world.slideAnim) {
    const t = Math.min(1, (now - world.slideAnim.start) / world.slideAnim.ms);
    const eased = 1 - Math.pow(1 - t, 3);
    px = world.slideAnim.from.x + (world.slideAnim.to.x - world.slideAnim.from.x) * eased;
    py = world.slideAnim.from.y + (world.slideAnim.to.y - world.slideAnim.from.y) * eased;
  }
  const cx = px * cell + cell / 2;
  const cy = py * cell + cell / 2;
  const r = cell * 0.32;
  ctx.fillStyle = 'rgba(22,35,58,0.25)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.9, r * 0.9, r * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  // Climber in a red parka, with a hood and a pack.
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.playerTrim;
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.25, r * 0.62, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(cx - r * 0.5, cy + r * 0.15, r, r * 0.18);
  ctx.fillStyle = '#16233a';
  ctx.beginPath();
  ctx.arc(cx - r * 0.28, cy - r * 0.05, r * 0.09, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.28, cy - r * 0.05, r * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a2a18';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.9, cy + r * 0.5);
  ctx.lineTo(cx - r * 1.25, cy + r * 1.05);
  ctx.moveTo(cx + r * 0.9, cy + r * 0.5);
  ctx.lineTo(cx + r * 1.25, cy + r * 1.05);
  ctx.stroke();
  // No text label: the red parka and skis read at every cell size,
  // and a label above the climber clips at the top row.
}

function drawBlizzard(ctx, world, w, h, now) {
  if (!world.blizzard) return;
  ctx.fillStyle = 'rgba(234,246,255,0.34)';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  const seed = Math.floor(now / 90);
  for (let i = 0; i < 90; i += 1) {
    const sx = ((i * 173 + seed * 41) % Math.max(1, w));
    const sy = ((i * 97 + seed * 67) % Math.max(1, h));
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + 14, sy + 5);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(22,35,58,0.85)';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('❄ BLIZZARD — visibility down ❄', w / 2, 20);
}
