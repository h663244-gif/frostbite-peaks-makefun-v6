// Fog-of-war minimap for Frostbite Peaks.
// One job: paint only the ice the climber has explored, plus the
// summit flag once it has been glimpsed, on the small map canvas.
import { PALETTE } from './config.js';
import { ICE } from './peaks.js';

export function drawMinimap(canvas, world) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#16233a';
  ctx.fillRect(0, 0, w, h);
  const cellW = w / world.cols;
  const cellH = h / world.rows;
  for (let y = 0; y < world.rows; y += 1) {
    for (let x = 0; x < world.cols; x += 1) {
      if (!world.explored[y][x]) continue;
      if (world.grid[y][x] === ICE) {
        ctx.fillStyle = '#cfe9f7';
      } else {
        ctx.fillStyle = '#5a6c8c';
      }
      ctx.fillRect(x * cellW, y * cellH, cellW + 0.5, cellH + 0.5);
    }
  }
  // Crystals and campfires show only where the map has filled in.
  for (const crystal of world.crystals) {
    if (crystal.taken || !world.explored[crystal.y][crystal.x]) continue;
    ctx.fillStyle = PALETTE.crystal;
    ctx.fillRect(crystal.x * cellW + cellW * 0.25, crystal.y * cellH + cellH * 0.25, cellW * 0.5, cellH * 0.5);
  }
  for (const fire of world.campfires) {
    if (!world.explored[fire.y][fire.x]) continue;
    ctx.fillStyle = PALETTE.campfire;
    ctx.beginPath();
    ctx.arc(fire.x * cellW + cellW / 2, fire.y * cellH + cellH / 2, Math.max(2, cellW * 0.3), 0, Math.PI * 2);
    ctx.fill();
  }
  if (world.explored[world.exit.y][world.exit.x]) {
    ctx.fillStyle = PALETTE.exitGlow;
    ctx.beginPath();
    ctx.arc(world.exit.x * cellW + cellW / 2, world.exit.y * cellH + cellH / 2, Math.max(3, cellW * 0.42), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#16233a';
    ctx.font = 'bold 7px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('E', world.exit.x * cellW + cellW / 2, world.exit.y * cellH + cellH / 2 + 2.5);
  }
  // The climber, ringed so it reads on the dark map.
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.arc(world.player.x * cellW + cellW / 2, world.player.y * cellH + cellH / 2, Math.max(3, cellW * 0.4), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
}
