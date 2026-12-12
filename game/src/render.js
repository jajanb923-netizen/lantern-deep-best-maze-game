// Lantern Deep — drawing the maze itself. Walls are chunky carved stone with a
// lit top face, floors carry theme decoration (moss, puddles, embers, crystals,
// star inlay), torches and the player's lantern push back a fog of darkness,
// and the exit gate is a tall brass arch that reads from across the room.

import { MAZE_VIEW, TILE } from './config.js';
import { isFloor, tileKey } from './maze.js';
import { tileHash } from './random.js';
import { spikesUp } from './world.js';

export function computeCamera(depth) {
  const viewTilesX = MAZE_VIEW.width / TILE;
  const viewTilesY = MAZE_VIEW.height / TILE;
  const maxX = Math.max(0, depth.maze.width - viewTilesX);
  const maxY = Math.max(0, depth.maze.height - viewTilesY);
  const cx = Math.min(maxX, Math.max(0, depth.player.x + 0.5 - viewTilesX / 2));
  const cy = Math.min(maxY, Math.max(0, depth.player.y + 0.5 - viewTilesY / 2));
  return { x: cx, y: cy, viewTilesX, viewTilesY };
}

export function tileToScreen(camera, tx, ty) {
  return {
    x: MAZE_VIEW.x + (tx - camera.x) * TILE,
    y: MAZE_VIEW.y + (ty - camera.y) * TILE,
  };
}

export function screenToTile(camera, px, py) {
  return {
    x: Math.floor(camera.x + (px - MAZE_VIEW.x) / TILE),
    y: Math.floor(camera.y + (py - MAZE_VIEW.y) / TILE),
  };
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export { roundedRect };

function drawFloorTile(ctx, theme, sx, sy, tx, ty, time) {
  ctx.fillStyle = (tx + ty) % 2 === 0 ? theme.floorA : theme.floorB;
  ctx.fillRect(sx, sy, TILE, TILE);
  ctx.strokeStyle = theme.floorLine;
  ctx.lineWidth = 1;
  ctx.strokeRect(sx + 0.5, sy + 0.5, TILE - 1, TILE - 1);
  const h1 = tileHash(tx, ty, 1);
  const h2 = tileHash(tx, ty, 2);
  const h3 = tileHash(tx, ty, 3);
  if (theme.decor === 'moss' && h1 < 0.42) {
    ctx.fillStyle = 'rgba(120,190,100,0.35)';
    for (let i = 0; i < 5; i += 1) {
      const gx = sx + 5 + tileHash(tx, ty, 10 + i) * 30;
      const gy = sy + 6 + tileHash(tx, ty, 20 + i) * 28;
      ctx.beginPath(); ctx.ellipse(gx, gy, 4 + h2 * 5, 2.5 + h3 * 3, h1 * 3, 0, Math.PI * 2); ctx.fill();
    }
    if (h2 < 0.16) { // tiny pale mushrooms in the moss
      ctx.fillStyle = '#e8f5d8';
      ctx.beginPath(); ctx.arc(sx + 10 + h3 * 18, sy + 12 + h1 * 16, 3, Math.PI, 0); ctx.fill();
      ctx.fillRect(sx + 9 + h3 * 18, sy + 12 + h1 * 16, 2, 4);
    }
  } else if (theme.decor === 'puddle' && h1 < 0.4) {
    const shimmer = 0.30 + 0.14 * Math.sin(time * 2 + tx * 1.3 + ty);
    ctx.fillStyle = `rgba(95,200,235,${shimmer})`;
    ctx.beginPath(); ctx.ellipse(sx + 20, sy + 21, 13 + h2 * 5, 7 + h3 * 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(200,240,255,0.5)';
    ctx.beginPath(); ctx.ellipse(sx + 16, sy + 18, 6, 2.6, -0.3, 0, Math.PI * 2); ctx.stroke();
  } else if (theme.decor === 'ember' && h1 < 0.38) {
    ctx.strokeStyle = `rgba(255,${120 + Math.floor(60 * Math.sin(time * 3 + tx + ty * 2))},40,0.75)`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(sx + 6 + h2 * 8, sy + 30);
    ctx.lineTo(sx + 16 + h3 * 8, sy + 20);
    ctx.lineTo(sx + 24 + h2 * 8, sy + 26);
    ctx.lineTo(sx + 33, sy + 14 + h3 * 8);
    ctx.stroke();
    ctx.lineWidth = 1;
  } else if (theme.decor === 'crystal' && h1 < 0.16) {
    ctx.fillStyle = 'rgba(196,165,255,0.85)';
    const bx = sx + 8 + h2 * 20;
    const by = sy + 32;
    ctx.beginPath();
    ctx.moveTo(bx, by); ctx.lineTo(bx + 4, by - 13 - h3 * 7); ctx.lineTo(bx + 8, by); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(165,243,252,0.8)';
    ctx.beginPath();
    ctx.moveTo(bx + 7, by); ctx.lineTo(bx + 10, by - 8 - h2 * 5); ctx.lineTo(bx + 13, by); ctx.closePath(); ctx.fill();
  } else if (theme.decor === 'star' && h1 < 0.36) {
    ctx.fillStyle = 'rgba(255,217,119,0.8)';
    const cx = sx + 8 + h2 * 24;
    const cy = sy + 8 + h3 * 24;
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const r = i % 2 === 0 ? 4.2 : 1.6;
      const a = (i / 8) * Math.PI * 2;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  }
  if (h3 > 0.86) { // worn crack
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.moveTo(sx + 4 + h1 * 10, sy + 34);
    ctx.lineTo(sx + 18, sy + 22 + h2 * 6);
    ctx.lineTo(sx + 30, sy + 30);
    ctx.stroke();
  }
}

function drawWallTile(ctx, theme, sx, sy, tx, ty, depth, time) {
  const floorBelow = isFloor(depth.maze, tx, ty + 1);
  ctx.fillStyle = theme.wallDark;
  ctx.fillRect(sx, sy, TILE, TILE);
  ctx.fillStyle = theme.wall;
  ctx.fillRect(sx, sy, TILE, TILE - 7);
  ctx.fillStyle = theme.wallTop;
  ctx.fillRect(sx, sy, TILE, 9);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(sx, sy, TILE, 2);
  // Brick courses, offset per tile so the wall reads as built stone.
  ctx.strokeStyle = theme.mortar;
  ctx.lineWidth = 1.4;
  const offset = tileHash(tx, ty, 7) > 0.5 ? 10 : 0;
  for (const rowY of [16, 26]) {
    ctx.beginPath(); ctx.moveTo(sx, sy + rowY); ctx.lineTo(sx + TILE, sy + rowY); ctx.stroke();
    for (const bx of [offset, offset + 20]) {
      if (bx > 0 && bx < TILE) {
        ctx.beginPath(); ctx.moveTo(sx + bx, sy + rowY - 10); ctx.lineTo(sx + bx, sy + rowY); ctx.stroke();
      }
    }
  }
  // Lit rims where the wall meets a corridor on either side.
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  if (isFloor(depth.maze, tx - 1, ty)) ctx.fillRect(sx, sy, 3, TILE);
  if (isFloor(depth.maze, tx + 1, ty)) ctx.fillRect(sx + TILE - 3, sy, 3, TILE);
  if (floorBelow) { // shadow the wall casts onto the corridor
    const grad = ctx.createLinearGradient(0, sy + TILE, 0, sy + TILE + 12);
    grad.addColorStop(0, 'rgba(0,0,0,0.38)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(sx, sy + TILE, TILE, 12);
  }
  // A torch on some corridor walls: warm pool of light, flickering flame.
  if (floorBelow && tileHash(tx, ty, 42) < 0.16) {
    const fx = sx + TILE / 2;
    const fy = sy + 24;
    const flicker = Math.sin(time * 11 + tx * 3.1 + ty * 1.7) * 1.6;
    const glow = ctx.createRadialGradient(fx, fy, 2, fx, fy, 62);
    glow.addColorStop(0, 'rgba(255,190,90,0.34)');
    glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(fx - 62, fy - 62, 124, 124);
    ctx.fillStyle = '#4a3220';
    ctx.fillRect(fx - 2, fy + 2, 4, 10);
    ctx.fillStyle = '#ffb84d';
    ctx.beginPath(); ctx.ellipse(fx + flicker * 0.4, fy - 3, 4.6, 8 + flicker, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.ellipse(fx + flicker * 0.4, fy - 1, 2.2, 4.4, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawExitGate(ctx, run, sx, sy, time) {
  const depth = run.depth;
  const unlocked = depth.keysHeld >= depth.level.keys;
  const cx = sx + TILE / 2;
  const pulse = 0.5 + 0.5 * Math.sin(time * 3.2);
  const glow = ctx.createRadialGradient(cx, sy + 20, 4, cx, sy + 20, 86);
  glow.addColorStop(0, unlocked ? `rgba(255,217,119,${0.5 + pulse * 0.25})` : 'rgba(255,217,119,0.28)');
  glow.addColorStop(1, 'rgba(255,217,119,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - 86, sy - 66, 172, 172);
  // Stone arch with brass doors, drawn taller than one tile so it towers.
  ctx.fillStyle = '#3a3f52';
  roundedRect(ctx, sx - 5, sy - 26, TILE + 10, TILE + 26, 8); ctx.fill();
  ctx.fillStyle = unlocked ? '#ffe9a3' : '#8a6a34';
  roundedRect(ctx, sx - 1, sy - 22, TILE + 2, TILE + 22, 7); ctx.fill();
  ctx.fillStyle = unlocked ? '#fff7d6' : '#6e5326';
  roundedRect(ctx, sx + 5, sy - 16, TILE - 10, TILE + 16, 6); ctx.fill();
  if (unlocked) { // light spilling out, doors open
    ctx.fillStyle = 'rgba(255,244,190,0.92)';
    ctx.beginPath();
    ctx.moveTo(cx - 7, sy - 14); ctx.lineTo(cx + 7, sy - 14);
    ctx.lineTo(cx + 17, sy + TILE); ctx.lineTo(cx - 17, sy + TILE);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.strokeStyle = '#4c3a18';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx, sy - 16); ctx.lineTo(cx, sy + TILE); ctx.stroke();
    // Padlock
    ctx.fillStyle = '#2b2110';
    roundedRect(ctx, cx - 8, sy + 12, 16, 14, 3); ctx.fill();
    ctx.strokeStyle = '#ffd977'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(cx, sy + 12, 6, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#ffd977';
    ctx.beginPath(); ctx.arc(cx, sy + 18, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  // Key pips + EXIT sign: the way out is labelled, never ambiguous.
  for (let i = 0; i < depth.level.keys; i += 1) {
    ctx.fillStyle = i < depth.keysHeld ? '#ffd977' : 'rgba(20,16,8,0.55)';
    ctx.beginPath();
    ctx.arc(cx + (i - (depth.level.keys - 1) / 2) * 13, sy - 31, 4.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const label = unlocked ? '★ EXIT — OPEN ★' : 'EXIT GATE';
  const w = ctx.measureText(label).width + 16;
  ctx.fillStyle = unlocked ? '#ffd977' : '#1d2438';
  roundedRect(ctx, cx - w / 2, sy - 52, w, 19, 9); ctx.fill();
  ctx.fillStyle = unlocked ? '#3a2a05' : '#ffd977';
  ctx.fillText(label, cx, sy - 38);
}

function drawKey(ctx, sx, sy, time, seed) {
  const bob = Math.sin(time * 3 + seed) * 3;
  const cx = sx + TILE / 2;
  const cy = sy + TILE / 2 + bob;
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 30);
  glow.addColorStop(0, 'rgba(255,217,119,0.55)');
  glow.addColorStop(1, 'rgba(255,217,119,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - 30, cy - 30, 60, 60);
  ctx.strokeStyle = '#ffd977';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx - 7, cy - 4, 7, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 2, cy + 1); ctx.lineTo(cx + 12, cy + 12);
  ctx.moveTo(cx + 7, cy + 7); ctx.lineTo(cx + 12, cy + 3);
  ctx.moveTo(cx + 11, cy + 11); ctx.lineTo(cx + 16, cy + 7);
  ctx.stroke();
  ctx.lineWidth = 1;
}

function drawShard(ctx, sx, sy, time, seed) {
  const bob = Math.sin(time * 3.6 + seed * 2) * 2.6;
  const cx = sx + TILE / 2;
  const cy = sy + TILE / 2 + bob;
  ctx.fillStyle = 'rgba(165,243,252,0.35)';
  ctx.beginPath(); ctx.arc(cx, cy, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a5f3fc';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 11); ctx.lineTo(cx + 6, cy); ctx.lineTo(cx, cy + 11); ctx.lineTo(cx - 6, cy);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 11); ctx.lineTo(cx + 3, cy - 2); ctx.lineTo(cx, cy + 3); ctx.lineTo(cx - 3, cy - 2);
  ctx.closePath(); ctx.fill();
}

function drawPickup(ctx, kind, sx, sy, time, seed) {
  const bob = Math.sin(time * 3 + seed) * 2.4;
  const cx = sx + TILE / 2;
  const cy = sy + TILE / 2 + bob;
  if (kind === 'oil') {
    ctx.fillStyle = 'rgba(251,191,36,0.32)';
    ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b45309';
    roundedRect(ctx, cx - 7, cy - 4, 14, 15, 4); ctx.fill();
    ctx.fillStyle = '#fbbf24';
    roundedRect(ctx, cx - 5, cy - 1, 10, 9, 3); ctx.fill();
    ctx.fillStyle = '#78350f';
    ctx.fillRect(cx - 3, cy - 10, 6, 6);
  } else if (kind === 'ink') {
    ctx.fillStyle = 'rgba(45,212,191,0.32)';
    ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f766e';
    roundedRect(ctx, cx - 8, cy - 3, 16, 14, 4); ctx.fill();
    ctx.fillStyle = '#2dd4bf';
    ctx.beginPath(); ctx.ellipse(cx, cy - 3, 8, 3.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f2dfae'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(cx + 2, cy - 4); ctx.lineTo(cx + 11, cy - 15); ctx.stroke();
    ctx.lineWidth = 1;
  } else { // flare
    ctx.fillStyle = 'rgba(251,146,60,0.36)';
    ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c2410c';
    roundedRect(ctx, cx - 4, cy - 2, 8, 14, 3); ctx.fill();
    ctx.fillStyle = '#fb923c';
    ctx.beginPath(); ctx.ellipse(cx, cy - 8, 4.4, 7.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff7e0';
    ctx.beginPath(); ctx.ellipse(cx, cy - 6, 2, 4, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawSpikes(ctx, sx, sy, up, warning) {
  ctx.fillStyle = '#232838';
  roundedRect(ctx, sx + 4, sy + 6, TILE - 8, TILE - 12, 4); ctx.fill();
  ctx.strokeStyle = warning ? '#fb7185' : '#3c435c';
  ctx.lineWidth = 1.6;
  roundedRect(ctx, sx + 4, sy + 6, TILE - 8, TILE - 12, 4); ctx.stroke();
  ctx.lineWidth = 1;
  const h = up ? 17 : 5;
  ctx.fillStyle = up ? '#e2e8f0' : '#64748b';
  for (const ox of [11, 20, 29]) {
    ctx.beginPath();
    ctx.moveTo(sx + ox - 4, sy + 31);
    ctx.lineTo(sx + ox, sy + 31 - h);
    ctx.lineTo(sx + ox + 4, sy + 31);
    ctx.closePath(); ctx.fill();
  }
}

function drawWisp(ctx, wisp, sx, sy, time) {
  const cx = sx + TILE / 2;
  const cy = sy + TILE / 2 + Math.sin(time * 4 + wisp.seed * 5) * 3.4;
  const stunned = wisp.stunned > 0;
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 40);
  glow.addColorStop(0, stunned ? 'rgba(148,163,184,0.4)' : 'rgba(167,139,250,0.5)');
  glow.addColorStop(1, 'rgba(167,139,250,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - 40, cy - 40, 80, 80);
  ctx.fillStyle = stunned ? 'rgba(148,163,184,0.85)' : 'rgba(196,181,253,0.92)';
  ctx.beginPath();
  ctx.moveTo(cx - 11, cy + 10);
  ctx.quadraticCurveTo(cx - 13, cy - 12, cx, cy - 15);
  ctx.quadraticCurveTo(cx + 13, cy - 12, cx + 11, cy + 10);
  for (let i = 0; i < 4; i += 1) {
    const wx = cx + 11 - i * 7.3;
    ctx.quadraticCurveTo(wx - 3.6, cy + 16 + Math.sin(time * 7 + i * 2 + wisp.seed) * 2.4, wx - 7.3, cy + 10);
  }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1e1033';
  if (stunned) {
    ctx.font = '800 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('× ×', cx, cy - 1);
    ctx.fillStyle = '#ffd977';
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.fillText('✦ ✦', cx, cy - 20 + Math.sin(time * 6) * 2);
  } else {
    ctx.beginPath(); ctx.ellipse(cx - 5, cy - 4, 2.8, 4.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 5, cy - 4, 2.8, 4.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx, cy + 4, 3.4, 4.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(cx - 6, cy - 6, 1.1, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 4, cy - 6, 1.1, 0, Math.PI * 2); ctx.fill();
  }
}

function drawCartographer(ctx, run, sx, sy, time) {
  const p = run.depth.player;
  const cx = sx + TILE / 2;
  const moving = p.moveT < 1;
  const bob = moving ? Math.abs(Math.sin(p.walkPhase)) * 3 : Math.sin(time * 2.2) * 0.8;
  const cy = sy + TILE / 2 - bob;
  const blink = p.invulnerable > 0 && Math.floor(time * 10) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.45;
  // Shadow + lantern pool
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, sy + TILE - 5, 13, 4.6, 0, 0, Math.PI * 2); ctx.fill();
  const lanternX = cx + p.facing.x * 15 + (p.facing.y !== 0 ? 13 : 0);
  const lanternY = cy + 7 + Math.sin(time * 5.2) * 2;
  // Cloak
  ctx.fillStyle = '#0e7490';
  ctx.beginPath();
  ctx.moveTo(cx - 11, cy + 15);
  ctx.quadraticCurveTo(cx - 13, cy - 6, cx, cy - 10);
  ctx.quadraticCurveTo(cx + 13, cy - 6, cx + 11, cy + 15);
  ctx.quadraticCurveTo(cx, cy + 19, cx - 11, cy + 15);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#155e75';
  ctx.beginPath();
  ctx.moveTo(cx - 11, cy + 15);
  ctx.quadraticCurveTo(cx, cy + 19, cx + 11, cy + 15);
  ctx.lineTo(cx + 8, cy + 6); ctx.lineTo(cx - 8, cy + 6);
  ctx.closePath(); ctx.fill();
  // Scarf
  ctx.fillStyle = '#e11d48';
  const scarfWave = Math.sin(time * 6 + p.walkPhase) * 3;
  ctx.beginPath();
  ctx.moveTo(cx - p.facing.x * 6, cy - 6);
  ctx.quadraticCurveTo(cx - p.facing.x * 18, cy - 2 + scarfWave, cx - p.facing.x * 22, cy + 5 + scarfWave);
  ctx.quadraticCurveTo(cx - p.facing.x * 12, cy + 4, cx - p.facing.x * 5, cy + 1);
  ctx.closePath(); ctx.fill();
  // Head + wide cartographer's hat with a map feather
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(cx, cy - 11, 8.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1f2937';
  ctx.beginPath(); ctx.arc(cx + p.facing.x * 3 - 3, cy - 11, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + p.facing.x * 3 + 3, cy - 11, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#92400e';
  ctx.beginPath(); ctx.ellipse(cx, cy - 16, 14.5, 4.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b45309';
  roundedRect(ctx, cx - 8, cy - 25, 16, 10, 4); ctx.fill();
  ctx.fillStyle = '#2dd4bf';
  ctx.beginPath();
  ctx.moveTo(cx + 7, cy - 24);
  ctx.quadraticCurveTo(cx + 17, cy - 33, cx + 19, cy - 24);
  ctx.quadraticCurveTo(cx + 12, cy - 20, cx + 7, cy - 21);
  ctx.closePath(); ctx.fill();
  // Rolled map on the back
  ctx.strokeStyle = '#f2dfae';
  ctx.lineWidth = 4.4;
  ctx.beginPath(); ctx.moveTo(cx - 10, cy + 2); ctx.lineTo(cx - 4, cy + 13); ctx.stroke();
  ctx.lineWidth = 1;
  // Arm + swinging brass lantern
  ctx.strokeStyle = '#0e7490';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(cx + 6, cy + 2); ctx.lineTo(lanternX, lanternY - 6); ctx.stroke();
  ctx.lineWidth = 1;
  ctx.fillStyle = '#78350f';
  roundedRect(ctx, lanternX - 6, lanternY - 7, 12, 15, 3); ctx.fill();
  ctx.fillStyle = '#ffd977';
  roundedRect(ctx, lanternX - 4, lanternY - 4, 8, 9, 2); ctx.fill();
  ctx.fillStyle = '#fff7d6';
  ctx.beginPath(); ctx.ellipse(lanternX, lanternY, 2.2, 3.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/** Draw the maze viewport: tiles, gate, pickups, wisps, player, fog, particles. */
export function drawMaze(ctx, run, time) {
  const depth = run.depth;
  const theme = depth.level.theme;
  const camera = computeCamera(depth);
  ctx.save();
  roundedRect(ctx, MAZE_VIEW.x, MAZE_VIEW.y, MAZE_VIEW.width, MAZE_VIEW.height, 14);
  ctx.clip();
  ctx.fillStyle = '#0a0d16';
  ctx.fillRect(MAZE_VIEW.x, MAZE_VIEW.y, MAZE_VIEW.width, MAZE_VIEW.height);
  if (run.shake > 0) {
    ctx.translate(Math.sin(time * 70) * run.shake * 9, Math.cos(time * 63) * run.shake * 7);
  }
  const x0 = Math.max(0, Math.floor(camera.x));
  const y0 = Math.max(0, Math.floor(camera.y));
  const x1 = Math.min(depth.maze.width - 1, Math.ceil(camera.x + camera.viewTilesX));
  const y1 = Math.min(depth.maze.height - 1, Math.ceil(camera.y + camera.viewTilesY));
  for (let ty = y0; ty <= y1; ty += 1) {
    for (let tx = x0; tx <= x1; tx += 1) {
      const { x: sx, y: sy } = tileToScreen(camera, tx, ty);
      if (isFloor(depth.maze, tx, ty)) drawFloorTile(ctx, theme, sx, sy, tx, ty, time);
      else drawWallTile(ctx, theme, sx, sy, tx, ty, depth, time);
    }
  }
  // Entrance marker
  {
    const { x: sx, y: sy } = tileToScreen(camera, depth.start.x, depth.start.y);
    ctx.strokeStyle = 'rgba(242,223,174,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sx + TILE / 2, sy + TILE / 2, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1;
    ctx.fillStyle = 'rgba(242,223,174,0.9)';
    ctx.font = '700 9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('IN', sx + TILE / 2, sy + TILE / 2 + 3);
  }
  // Chalk marks the player dropped
  for (const key of depth.chalk) {
    const [tx, ty] = key.split(',').map(Number);
    if (tx < x0 || tx > x1 || ty < y0 || ty > y1) continue;
    const { x: sx, y: sy } = tileToScreen(camera, tx, ty);
    ctx.strokeStyle = 'rgba(255,247,224,0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx + 11, sy + 11); ctx.lineTo(sx + TILE - 11, sy + TILE - 11);
    ctx.moveTo(sx + TILE - 11, sy + 11); ctx.lineTo(sx + 11, sy + TILE - 11);
    ctx.stroke();
    ctx.lineWidth = 1;
  }
  for (const spike of depth.spikes) {
    if (spike.x < x0 || spike.x > x1 || spike.y < y0 || spike.y > y1) continue;
    const { x: sx, y: sy } = tileToScreen(camera, spike.x, spike.y);
    const cycle = (depth.elapsed / 2.4 + spike.phase) % 1;
    drawSpikes(ctx, sx, sy, spikesUp(spike, depth.elapsed), cycle > 0.82 && cycle < 1);
  }
  // Click-to-walk route dots
  ctx.fillStyle = 'rgba(255,247,224,0.75)';
  for (const stepTile of depth.player.path.slice(0, 14)) {
    const { x: sx, y: sy } = tileToScreen(camera, stepTile.x, stepTile.y);
    ctx.beginPath(); ctx.arc(sx + TILE / 2, sy + TILE / 2, 3.2, 0, Math.PI * 2); ctx.fill();
  }
  depth.shards.forEach((shard, i) => {
    if (shard.taken || shard.x < x0 || shard.x > x1 || shard.y < y0 || shard.y > y1) return;
    const { x: sx, y: sy } = tileToScreen(camera, shard.x, shard.y);
    drawShard(ctx, sx, sy, time, i);
  });
  depth.oilFlasks.forEach((flask, i) => {
    if (flask.taken) return;
    const { x: sx, y: sy } = tileToScreen(camera, flask.x, flask.y);
    drawPickup(ctx, 'oil', sx, sy, time, i * 2);
  });
  depth.inkPots.forEach((pot, i) => {
    if (pot.taken) return;
    const { x: sx, y: sy } = tileToScreen(camera, pot.x, pot.y);
    drawPickup(ctx, 'ink', sx, sy, time, i * 3 + 1);
  });
  depth.flarePickups.forEach((flare, i) => {
    if (flare.taken) return;
    const { x: sx, y: sy } = tileToScreen(camera, flare.x, flare.y);
    drawPickup(ctx, 'flare', sx, sy, time, i * 5 + 2);
  });
  depth.keys.forEach((key, i) => {
    if (key.taken) return;
    const { x: sx, y: sy } = tileToScreen(camera, key.x, key.y);
    drawKey(ctx, sx, sy, time, i * 2.4);
  });
  {
    const { x: sx, y: sy } = tileToScreen(camera, depth.exit.x, depth.exit.y);
    drawExitGate(ctx, run, sx, sy, time);
  }
  for (const wisp of depth.wisps) {
    const { x: sx, y: sy } = tileToScreen(camera, wisp.x, wisp.y);
    drawWisp(ctx, wisp, sx, sy, time);
  }
  {
    const { x: sx, y: sy } = tileToScreen(camera, depth.player.x, depth.player.y);
    drawCartographer(ctx, run, sx, sy, time);
  }
  // Fog of darkness: a radial hole around the lantern, deeper when oil is low.
  const playerScreen = tileToScreen(camera, depth.player.x, depth.player.y);
  const pcx = playerScreen.x + TILE / 2;
  const pcy = playerScreen.y + TILE / 2;
  const oilFactor = 0.45 + 0.55 * (depth.oil / 100);
  const lightRadius = (235 + Math.sin(time * 7) * 6 + depth.flareRing * 330) * oilFactor + depth.flareRing * 160;
  const fog = ctx.createRadialGradient(pcx, pcy, lightRadius * 0.34, pcx, pcy, lightRadius * 1.55);
  fog.addColorStop(0, `${theme.fog}0)`);
  fog.addColorStop(0.55, `${theme.fog}${depth.level.darkness * 0.42})`);
  fog.addColorStop(1, `${theme.fog}${depth.level.darkness})`);
  ctx.fillStyle = fog;
  ctx.fillRect(MAZE_VIEW.x - 20, MAZE_VIEW.y - 20, MAZE_VIEW.width + 40, MAZE_VIEW.height + 40);
  if (depth.flareRing > 0) {
    ctx.strokeStyle = `rgba(251,146,60,${depth.flareRing * 0.85})`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(pcx, pcy, (1 - depth.flareRing) * 430 + 40, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1;
  }
  // Particles and floating score text ride above the fog.
  for (const particle of depth.particles) {
    const { x: sx, y: sy } = tileToScreen(camera, particle.x, particle.y);
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.colour;
    ctx.beginPath();
    ctx.arc(sx + TILE / 2, sy + TILE / 2, particle.size * TILE, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const floaterItem of depth.floaters) {
    const { x: sx, y: sy } = tileToScreen(camera, floaterItem.x, floaterItem.y);
    ctx.globalAlpha = Math.min(1, floaterItem.life);
    ctx.fillStyle = 'rgba(10,12,20,0.75)';
    const w = ctx.measureText(floaterItem.text).width + 14;
    roundedRect(ctx, sx + TILE / 2 - w / 2, sy - 12, w, 21, 10); ctx.fill();
    ctx.fillStyle = floaterItem.colour;
    ctx.fillText(floaterItem.text, sx + TILE / 2, sy + 3);
  }
  ctx.globalAlpha = 1;
  if (run.flash > 0) {
    ctx.fillStyle = `rgba(225,29,72,${run.flash * 0.55})`;
    ctx.fillRect(MAZE_VIEW.x, MAZE_VIEW.y, MAZE_VIEW.width, MAZE_VIEW.height);
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(232,179,75,0.55)';
  ctx.lineWidth = 2;
  roundedRect(ctx, MAZE_VIEW.x, MAZE_VIEW.y, MAZE_VIEW.width, MAZE_VIEW.height, 14);
  ctx.stroke();
  ctx.lineWidth = 1;
  return camera;
}
