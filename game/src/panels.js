// Lantern Deep — the counted run around the maze: top bar, the cartographer's
// parchment map that fills in as tiles are explored, objectives, bars for oil
// and stamina, and the title / depth-clear / game-over / victory screens.

import { BOTTOM_BAR, COLOURS, PANEL, TOP_BAR, VIEW } from './config.js';
import { isFloor, tileKey } from './maze.js';
import { roundedRect } from './render.js';
import {
  formatClock, gradeFor, mapPercent, SCREEN_DEPTH_CLEAR, SCREEN_OVER,
  SCREEN_TITLE, SCREEN_WIN,
} from './world.js';

function panelBox(ctx, x, y, w, h, fill = 'rgba(17,22,38,0.92)') {
  ctx.fillStyle = fill;
  roundedRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(232,179,75,0.45)';
  ctx.lineWidth = 1.6;
  roundedRect(ctx, x, y, w, h, 14); ctx.stroke();
  ctx.lineWidth = 1;
}

function heart(ctx, cx, cy, filled) {
  ctx.fillStyle = filled ? '#fb7185' : 'rgba(148,163,184,0.35)';
  ctx.beginPath();
  ctx.moveTo(cx, cy + 8);
  ctx.bezierCurveTo(cx - 13, cy - 2, cx - 8, cy - 12, cx, cy - 5);
  ctx.bezierCurveTo(cx + 8, cy - 12, cx + 13, cy - 2, cx, cy + 8);
  ctx.fill();
}

function keyIcon(ctx, cx, cy, held) {
  ctx.strokeStyle = held ? '#ffd977' : 'rgba(148,163,184,0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx - 5, cy - 3, 5.4, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 1, cy + 1); ctx.lineTo(cx + 9, cy + 9);
  ctx.moveTo(cx + 5, cy + 5); ctx.lineTo(cx + 9, cy + 2);
  ctx.stroke();
  ctx.lineWidth = 1;
}

export function drawTopBar(ctx, run, time) {
  const depth = run.depth;
  ctx.fillStyle = '#0d1120';
  ctx.fillRect(TOP_BAR.x, TOP_BAR.y, TOP_BAR.width, TOP_BAR.height);
  ctx.fillStyle = 'rgba(232,179,75,0.7)';
  ctx.fillRect(0, TOP_BAR.height - 2, VIEW.width, 2);
  ctx.textAlign = 'left';
  ctx.fillStyle = COLOURS.brassBright;
  ctx.font = '900 27px Georgia, serif';
  ctx.fillText('🏮 LANTERN DEEP', 18, 36);
  ctx.fillStyle = COLOURS.muted;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('the cartographer’s maze — map it, key it, escape it', 20, 55);
  // Depth pips
  for (let i = 0; i < 5; i += 1) {
    const cx = 520 + i * 34;
    ctx.fillStyle = i < run.depthsCleared ? '#2dd4bf' : i === run.depthIndex ? '#ffd977' : 'rgba(148,163,184,0.35)';
    ctx.beginPath(); ctx.arc(cx, 30, i === run.depthIndex ? 11 : 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#10131f';
    ctx.font = '800 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), cx, 34);
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = COLOURS.paper;
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText(depth.level.name, 700, 30);
  ctx.fillStyle = COLOURS.muted;
  ctx.font = '600 12.5px system-ui, sans-serif';
  const objective = depth.keysHeld >= depth.level.keys
    ? 'Objective: reach the EXIT gate ★'
    : `Objective: find ${depth.level.keys - depth.keysHeld} more brass key(s)`;
  ctx.fillText(objective, 700, 50);
  // Score, right aligned
  ctx.textAlign = 'right';
  ctx.fillStyle = COLOURS.muted;
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.fillText('SCORE', 1262, 22);
  ctx.fillStyle = COLOURS.brassBright;
  ctx.font = '900 27px system-ui, sans-serif';
  ctx.fillText(run.score.toLocaleString('en-US'), 1262, 50);
  ctx.textAlign = 'left';
  void time;
}

/** The parchment map: unexplored is blank paper, explored corridors ink in. */
export function drawParchmentMap(ctx, run, x, y, w, h, time) {
  const depth = run.depth;
  const maze = depth.maze;
  ctx.fillStyle = COLOURS.parchment;
  roundedRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = '#a97e3f';
  ctx.lineWidth = 2;
  roundedRect(ctx, x, y, w, h, 10); ctx.stroke();
  ctx.lineWidth = 1;
  const scale = Math.min((w - 18) / maze.width, (h - 18) / maze.height);
  const ox = x + (w - maze.width * scale) / 2;
  const oy = y + (h - maze.height * scale) / 2;
  // Faint compass rose on the blank paper
  ctx.strokeStyle = 'rgba(140,105,55,0.35)';
  ctx.beginPath(); ctx.arc(x + w - 34, y + 32, 17, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(140,105,55,0.6)';
  ctx.font = '800 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', x + w - 34, y + 22);
  ctx.beginPath();
  ctx.moveTo(x + w - 34, y + 18); ctx.lineTo(x + w - 30, y + 34);
  ctx.lineTo(x + w - 34, y + 30); ctx.lineTo(x + w - 38, y + 34);
  ctx.closePath(); ctx.fill();
  for (let ty = 0; ty < maze.height; ty += 1) {
    for (let tx = 0; tx < maze.width; tx += 1) {
      if (!depth.explored.has(tileKey(tx, ty))) continue;
      const px = ox + tx * scale;
      const py = oy + ty * scale;
      if (isFloor(maze, tx, ty)) {
        ctx.fillStyle = '#fbf0cd';
        ctx.fillRect(px, py, scale + 0.6, scale + 0.6);
      } else {
        ctx.fillStyle = '#7a5c33';
        ctx.fillRect(px, py, scale + 0.6, scale + 0.6);
        ctx.fillStyle = '#96733f';
        ctx.fillRect(px, py, scale + 0.6, Math.max(1.4, scale * 0.32));
      }
    }
  }
  // Chalk crosses, keys still out there (once their tile is mapped), shards faint
  ctx.strokeStyle = '#c2410c';
  ctx.lineWidth = 1.8;
  for (const key of depth.chalk) {
    const [tx, ty] = key.split(',').map(Number);
    const px = ox + (tx + 0.5) * scale;
    const py = oy + (ty + 0.5) * scale;
    ctx.beginPath();
    ctx.moveTo(px - 3.4, py - 3.4); ctx.lineTo(px + 3.4, py + 3.4);
    ctx.moveTo(px + 3.4, py - 3.4); ctx.lineTo(px - 3.4, py + 3.4);
    ctx.stroke();
  }
  ctx.lineWidth = 1;
  for (const key of depth.keys) {
    if (key.taken || !depth.explored.has(tileKey(key.x, key.y))) continue;
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.arc(ox + (key.x + 0.5) * scale, oy + (key.y + 0.5) * scale, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff7e0';
    ctx.font = '800 7px system-ui, sans-serif';
    ctx.fillText('K', ox + (key.x + 0.5) * scale, oy + (key.y + 0.5) * scale + 2.4);
  }
  // Entrance and the exit star (shown once seen, or once every key is held)
  ctx.fillStyle = '#0f766e';
  ctx.beginPath();
  ctx.arc(ox + (depth.start.x + 0.5) * scale, oy + (depth.start.y + 0.5) * scale, 4.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 7px system-ui, sans-serif';
  ctx.fillText('IN', ox + (depth.start.x + 0.5) * scale, oy + (depth.start.y + 0.5) * scale + 2.4);
  if (depth.exitSeen || depth.keysHeld >= depth.level.keys) {
    const ex = ox + (depth.exit.x + 0.5) * scale;
    const ey = oy + (depth.exit.y + 0.5) * scale;
    const pulse = 1 + Math.sin(time * 4) * 0.16;
    ctx.fillStyle = 'rgba(232,179,75,0.45)';
    ctx.beginPath(); ctx.arc(ex, ey, 12 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b45309';
    ctx.font = '900 17px system-ui, sans-serif';
    ctx.fillText('★', ex, ey + 6);
    ctx.font = '900 10px system-ui, sans-serif';
    ctx.fillText('EXIT', ex, ey - 13);
  }
  // Player: teal dot with a white ring and facing tick
  const px = ox + (depth.player.x + 0.5) * scale;
  const py = oy + (depth.player.y + 0.5) * scale;
  ctx.fillStyle = '#0e7490';
  ctx.beginPath(); ctx.arc(px, py, 6.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(px, py, 6.4, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 1;
  ctx.fillStyle = '#ffd977';
  ctx.beginPath(); ctx.arc(px, py, 2.6, 0, Math.PI * 2); ctx.fill();
}

function statCell(ctx, x, y, w, label, value, colour = COLOURS.paper, valueSize = 24) {
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  roundedRect(ctx, x, y, w, 58, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  roundedRect(ctx, x, y, w, 58, 10); ctx.stroke();
  ctx.fillStyle = COLOURS.muted;
  ctx.font = '700 10.5px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 11, y + 18);
  ctx.fillStyle = colour;
  ctx.font = `900 ${valueSize}px system-ui, sans-serif`;
  ctx.fillText(value, x + 11, y + 47);
}

function meterBar(ctx, x, y, w, fraction, colour, label, valueText) {
  ctx.fillStyle = COLOURS.muted;
  ctx.font = '700 10.5px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 5);
  ctx.textAlign = 'right';
  ctx.fillStyle = COLOURS.paper;
  ctx.font = '800 11px system-ui, sans-serif';
  ctx.fillText(valueText, x + w, y - 5);
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  roundedRect(ctx, x, y, w, 11, 5); ctx.fill();
  ctx.fillStyle = colour;
  const filled = Math.max(0, Math.min(1, fraction)) * w;
  if (filled > 4) { roundedRect(ctx, x, y, filled, 11, 5); ctx.fill(); }
}

export function drawSidePanel(ctx, run, time) {
  const depth = run.depth;
  panelBox(ctx, PANEL.x, PANEL.y, PANEL.width, PANEL.height);
  const x = PANEL.x + 16;
  const w = PANEL.width - 32;
  ctx.fillStyle = COLOURS.brassBright;
  ctx.font = '900 16px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('🗺 CARTOGRAPHER’S MAP', x, PANEL.y + 28);
  ctx.fillStyle = COLOURS.muted;
  ctx.font = '600 11.5px system-ui, sans-serif';
  ctx.fillText('fills in as you explore — blank paper is unmapped', x, PANEL.y + 46);
  ctx.textAlign = 'right';
  ctx.fillStyle = COLOURS.teal;
  ctx.font = '900 19px system-ui, sans-serif';
  ctx.fillText(`${mapPercent(run)}%`, PANEL.x + PANEL.width - 16, PANEL.y + 30);
  ctx.textAlign = 'left';
  drawParchmentMap(ctx, run, x, PANEL.y + 56, w, 252, time);
  // Legend
  ctx.textAlign = 'left';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillStyle = COLOURS.muted;
  ctx.fillText('● you    ★ exit gate    K brass key    ✕ chalk mark    IN entrance', x, PANEL.y + 328);
  // Timed and counted: the run in numbers
  const lowTime = depth.timeLeft < 30;
  statCell(ctx, x, PANEL.y + 340, 164, '⏱ TIME LEFT', formatClock(depth.timeLeft),
    lowTime && Math.floor(time * 2) % 2 === 0 ? '#fb7185' : COLOURS.paper, 27);
  statCell(ctx, x + 176, PANEL.y + 340, 168, '👣 STEPS THIS DEPTH', String(depth.steps), COLOURS.paper, 27);
  statCell(ctx, x, PANEL.y + 406, 164, 'ELAPSED', formatClock(depth.elapsed), COLOURS.paper, 22);
  statCell(ctx, x + 176, PANEL.y + 406, 168, 'PAR (SHORTEST WAY OUT)', `${depth.parSteps} steps`, COLOURS.teal, 19);
  // Keys, hearts, shards, flares
  const rowY = PANEL.y + 492;
  ctx.fillStyle = COLOURS.muted;
  ctx.font = '700 10.5px system-ui, sans-serif';
  ctx.fillText('BRASS KEYS', x, rowY - 14);
  for (let i = 0; i < depth.level.keys; i += 1) keyIcon(ctx, x + 16 + i * 30, rowY + 4, i < depth.keysHeld);
  ctx.fillText('HEARTS', x + 118, rowY - 14);
  for (let i = 0; i < 3; i += 1) heart(ctx, x + 132 + i * 28, rowY + 4, i < run.hearts);
  ctx.fillText('SHARDS', x + 222, rowY - 14);
  ctx.fillStyle = '#a5f3fc';
  ctx.font = '900 19px system-ui, sans-serif';
  ctx.fillText(`◆ ${depth.shardsHeld}/${depth.shards.length}`, x + 222, rowY + 10);
  ctx.fillStyle = COLOURS.muted;
  ctx.font = '700 10.5px system-ui, sans-serif';
  ctx.fillText('FLARES (E)', x + 302, rowY - 14);
  ctx.fillStyle = '#fb923c';
  ctx.font = '900 19px system-ui, sans-serif';
  ctx.fillText(`✺ ${run.flares}`, x + 302, rowY + 10);
  if (depth.combo > 1) {
    ctx.fillStyle = '#ffd977';
    ctx.font = '900 14px system-ui, sans-serif';
    ctx.fillText(`SHARD COMBO ×${depth.combo}`, x + 222, rowY + 30);
  }
  meterBar(ctx, x, PANEL.y + 548, w, depth.oil / 100,
    depth.oil < 25 ? '#fb7185' : '#fbbf24', '🏮 LANTERN OIL', `${Math.round(depth.oil)}%`);
  meterBar(ctx, x, PANEL.y + 584, w, depth.stamina / 100, '#2dd4bf', '💨 DASH STAMINA (SHIFT)', `${Math.round(depth.stamina)}%`);
  ctx.fillStyle = depth.oil < 25 ? '#fb7185' : COLOURS.muted;
  ctx.font = '600 11.5px system-ui, sans-serif';
  ctx.fillText(depth.oil < 25
    ? 'Oil low — light shrinks and wisps quicken. Find a flask!'
    : 'Wrong turns cost time, oil and steps. Chalk your dead ends (C).',
  x, PANEL.y + 620);
}

export function drawBottomBar(ctx, run) {
  ctx.fillStyle = '#0d1120';
  ctx.fillRect(BOTTOM_BAR.x, BOTTOM_BAR.y, BOTTOM_BAR.width, BOTTOM_BAR.height);
  ctx.fillStyle = 'rgba(232,179,75,0.7)';
  ctx.fillRect(0, BOTTOM_BAR.y, VIEW.width, 2);
  if (run.messageTime > 0 && run.message) {
    ctx.fillStyle = COLOURS.paper;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(run.message, 18, BOTTOM_BAR.y + 28);
  }
  ctx.fillStyle = COLOURS.muted;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Move WASD / arrows  ·  Click a mapped tile to walk there  ·  Shift dash  ·  E flare  ·  C / right-click chalk  ·  M sound  ·  P pause  ·  R restart depth',
    18, BOTTOM_BAR.y + 54);
}

function overlayCard(ctx, title, titleColour, lines, prompt, time) {
  ctx.fillStyle = 'rgba(5,8,16,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 640;
  const h = 150 + lines.length * 30;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2 - 14;
  panelBox(ctx, x, y, w, h, 'rgba(13,17,32,0.97)');
  ctx.strokeStyle = COLOURS.brass;
  ctx.lineWidth = 2.4;
  roundedRect(ctx, x, y, w, h, 14); ctx.stroke();
  ctx.lineWidth = 1;
  ctx.textAlign = 'center';
  ctx.fillStyle = titleColour;
  let titleSize = 40;
  ctx.font = `900 ${titleSize}px Georgia, serif`;
  while (ctx.measureText(title).width > w - 48 && titleSize > 22) {
    titleSize -= 2;
    ctx.font = `900 ${titleSize}px Georgia, serif`;
  }
  ctx.fillText(title, VIEW.width / 2, y + 58);
  ctx.font = '600 17px system-ui, sans-serif';
  lines.forEach((line, i) => {
    ctx.fillStyle = line.colour ?? COLOURS.paper;
    ctx.font = line.bold ? '800 18px system-ui, sans-serif' : '600 16.5px system-ui, sans-serif';
    ctx.fillText(line.text, VIEW.width / 2, y + 98 + i * 30);
  });
  if (prompt && Math.floor(time * 1.6) % 2 === 0) {
    ctx.fillStyle = COLOURS.brassBright;
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.fillText(prompt, VIEW.width / 2, y + h - 24);
  }
  ctx.textAlign = 'left';
}

export function drawScreenOverlay(ctx, run, time) {
  const depth = run.depth;
  if (run.screen === SCREEN_TITLE) {
    overlayCard(ctx, '🏮 LANTERN DEEP', COLOURS.brassBright, [
      { text: 'Five mazes below the old gatehouse. One lantern. One map', },
      { text: 'that only fills where your own feet have been.' },
      { text: 'Find the brass keys in the dead ends, mark your wrong turns', },
      { text: 'with chalk, dodge the wisps, and reach the EXIT gate', },
      { text: 'before the clock — and the oil — run out.', },
      { text: 'WASD / arrows move · click a mapped tile to walk · Shift dash', colour: COLOURS.teal, bold: true },
      { text: 'E flare (reveals map, stuns wisps) · C chalk mark · M sound', colour: COLOURS.teal, bold: true },
    ], 'Press ENTER or click to descend', time);
  } else if (run.screen === SCREEN_DEPTH_CLEAR) {
    overlayCard(ctx, '★ DEPTH CLEARED ★', '#2dd4bf', [
      { text: `${depth.level.name} — mapped and escaped.`, bold: true },
      { text: `Time ${formatClock(depth.elapsed)}  ·  Steps ${depth.steps} (par ${depth.parSteps})  ·  Map ${mapPercent(run)}%` },
      { text: `Shards ◆ ${depth.shardsHeld}/${depth.shards.length}  ·  Keys ${depth.keysHeld}/${depth.level.keys}  ·  Hearts ${run.hearts}` },
      { text: `Clear bonus +${depth.clearBonus.toLocaleString('en-US')}  (depth + time left + hearts kept)`, colour: COLOURS.brassBright, bold: true },
      { text: `Score ${run.score.toLocaleString('en-US')} — hearts restored. Deeper is darker…` },
    ], 'Press ENTER for the next depth', time);
  } else if (run.screen === SCREEN_OVER) {
    overlayCard(ctx, 'THE LANTERN GOES OUT', '#fb7185', [
      { text: run.message || 'The deep keeps its map.', bold: true },
      { text: `${depth.level.name}  ·  Map ${mapPercent(run)}%  ·  Steps ${depth.steps}  ·  Time ${formatClock(depth.elapsed)}` },
      { text: `Depths cleared ${run.depthsCleared}/5  ·  Shards ◆ ${run.totalShards}  ·  Score ${run.score.toLocaleString('en-US')}` },
      { text: 'Retry this depth for −500 score, hearts and lantern restored.' },
    ], 'Press ENTER to retry this depth', time);
  } else if (run.screen === SCREEN_WIN) {
    overlayCard(ctx, '★ THE WHOLE DEEP, MAPPED ★', COLOURS.brassBright, [
      { text: 'All five depths escaped. The parchment is full.', bold: true },
      { text: `Total time ${formatClock(run.totalTime)}  ·  Total steps ${run.totalSteps}  ·  Shards ◆ ${run.totalShards}` },
      { text: `Best shard combo ×${run.bestCombo}  ·  Hearts left ${run.hearts}` },
      { text: `FINAL SCORE ${run.score.toLocaleString('en-US')}`, colour: COLOURS.brassBright, bold: true },
      { text: `Grade: ${gradeFor(run)}`, colour: '#2dd4bf', bold: true },
    ], 'Press ENTER to descend again', time);
  }
}
