// Lantern Deep — the rules. A run is five depths; each depth is a seeded maze
// with brass keys locking the exit gate, star shards worth detouring for, oil
// that keeps the lantern bright, wisps that hunt by the corridors but fear the lantern's face, spike traps
// on a timer, and a map that only fills where the cartographer has actually been.
// A wrong turn costs clock, oil and steps — all three are counted on the panel.

import {
  DASH_SPEED, EXPLORE_RADIUS, OIL_DRAIN_PER_SECOND, OIL_MAX, PLAYER_SPEED,
  SCORE, START_FLARES, START_HEARTS, WISP_SPEED,
} from './config.js';
import { LEVELS } from './levels.js';
import { deadEnds, distanceField, findPath, floorNeighbours, generateMaze, isFloor, tileKey } from './maze.js';
import { makeRng, shuffleWith } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_DEPTH_CLEAR = 'depth-clear';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

export function createRun(seed = 20261212) {
  const run = {
    seed,
    screen: SCREEN_TITLE,
    depthIndex: 0,
    score: 0,
    hearts: START_HEARTS,
    flares: START_FLARES,
    totalSteps: 0,
    totalTime: 0,
    totalShards: 0,
    depthsCleared: 0,
    bestCombo: 0,
    message: '',
    messageTime: 0,
    shake: 0,
    flash: 0,
    events: [],
    depth: null,
  };
  startDepth(run, 0);
  return run;
}

function pickSpread(rng, spots, count, minGap, taken) {
  const chosen = [];
  for (const spot of shuffleWith(rng, spots)) {
    if (chosen.length >= count) break;
    const key = tileKey(spot.x, spot.y);
    if (taken.has(key)) continue;
    if (chosen.some((c) => Math.abs(c.x - spot.x) + Math.abs(c.y - spot.y) < minGap)) continue;
    chosen.push(spot);
    taken.add(key);
  }
  return chosen;
}

export function startDepth(run, depthIndex) {
  const level = LEVELS[depthIndex];
  const rng = makeRng(run.seed + depthIndex * 7919);
  const maze = generateMaze(level.cellsWide, level.cellsHigh, level.braid, rng);
  const start = { x: 1, y: 1 };
  const dist = distanceField(maze, start.x, start.y);
  // The exit is the farthest reachable tile from the entrance, so the way out
  // is always worth finding and never next door.
  let exit = start;
  let exitDist = -1;
  for (let y = 1; y < maze.height - 1; y += 1) {
    for (let x = 1; x < maze.width - 1; x += 1) {
      const d = dist[y * maze.width + x];
      if (d > exitDist) { exitDist = d; exit = { x, y }; }
    }
  }
  const floors = [];
  for (let y = 1; y < maze.height - 1; y += 1) {
    for (let x = 1; x < maze.width - 1; x += 1) {
      if (isFloor(maze, x, y)) floors.push({ x, y, d: dist[y * maze.width + x] });
    }
  }
  const taken = new Set([tileKey(start.x, start.y), tileKey(exit.x, exit.y)]);
  const ends = deadEnds(maze).filter((p) => dist[p.y * maze.width + p.x] > 8);
  // Keys hide in dead ends far from the entrance: exploring wrong turns pays.
  const keys = pickSpread(rng, ends.length >= level.keys ? ends : floors.filter((f) => f.d > 12),
    level.keys, 8, taken).map((p) => ({ ...p, taken: false }));
  const far = floors.filter((f) => f.d > 6);
  const shards = pickSpread(rng, far, level.shards, 3, taken).map((p) => ({ ...p, taken: false }));
  const oilFlasks = pickSpread(rng, far, level.oilFlasks, 7, taken).map((p) => ({ ...p, taken: false }));
  const inkPots = pickSpread(rng, far, level.inkPots, 7, taken).map((p) => ({ ...p, taken: false }));
  const flarePickups = pickSpread(rng, far, level.flarePickups, 7, taken).map((p) => ({ ...p, taken: false }));
  const spikes = pickSpread(rng, floors.filter((f) => f.d > 10 && floorNeighbours(maze, f.x, f.y).length >= 2),
    level.spikes, 5, taken).map((p, i) => ({ ...p, phase: (i % 4) / 4 }));
  const wispSpots = pickSpread(rng, floors.filter((f) => f.d > exitDist * 0.45), level.wisps, 9, new Set());
  const wisps = wispSpots.map((p, i) => ({
    tx: p.x, ty: p.y, x: p.x, y: p.y, fromX: p.x, fromY: p.y, moveT: 1,
    home: { ...p }, patrol: null, stunned: 0, seed: i * 1.7 + depthIndex,
  }));

  run.depthIndex = depthIndex;
  run.depth = {
    level, maze, start, exit, parSteps: exitDist,
    player: {
      tx: start.x, ty: start.y, x: start.x, y: start.y,
      fromX: start.x, fromY: start.y, moveT: 1, facing: { x: 1, y: 0 },
      path: [], dashing: false, invulnerable: 0, walkPhase: 0,
    },
    keys, shards, oilFlasks, inkPots, flarePickups, spikes, wisps,
    explored: new Set(), chalk: new Set(), particles: [], floaters: [],
    keysHeld: 0, shardsHeld: 0, combo: 0, comboTimer: 0,
    timeLeft: level.timeLimit, elapsed: 0, steps: 0,
    oil: OIL_MAX, stamina: 100, flareRing: 0, exitSeen: false,
    lastSafe: { ...start }, finished: false, clearBonus: 0,
  };
  exploreAround(run, start.x, start.y, EXPLORE_RADIUS);
  say(run, `${level.name} — find ${level.keys} brass keys, then the exit gate.`);
  return run.depth;
}

export function say(run, text) {
  run.message = text;
  run.messageTime = 4.5;
}

function exploreAround(run, cx, cy, radius) {
  const { maze, explored } = run.depth;
  for (let y = cy - radius; y <= cy + radius; y += 1) {
    for (let x = cx - radius; x <= cx + radius; x += 1) {
      if (x < 0 || y < 0 || x >= maze.width || y >= maze.height) continue;
      if (Math.abs(x - cx) + Math.abs(y - cy) <= radius + 1) explored.add(tileKey(x, y));
    }
  }
  if (explored.has(tileKey(run.depth.exit.x, run.depth.exit.y))) run.depth.exitSeen = true;
}

export function mapPercent(run) {
  const { maze, explored } = run.depth;
  return Math.round((explored.size / (maze.width * maze.height)) * 100);
}

function burst(run, x, y, colour, count, speed = 2.2) {
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.35;
    run.depth.particles.push({
      x, y, vx: Math.cos(angle) * speed * (0.4 + (i % 5) / 6),
      vy: Math.sin(angle) * speed * (0.4 + (i % 4) / 6) - 0.6,
      life: 0.7, maxLife: 0.7, colour, size: 0.09 + (i % 3) * 0.035,
    });
  }
}

function floater(run, x, y, text, colour) {
  run.depth.floaters.push({ x, y, text, colour, life: 1.25 });
}

function addScore(run, points, x, y, label) {
  run.score += points;
  if (label) floater(run, x, y - 0.55, label, '#ffd977');
}

function hurt(run, reason, knockBack = false) {
  const depth = run.depth;
  if (depth.player.invulnerable > 0 || depth.finished) return;
  run.hearts -= 1;
  depth.player.invulnerable = 2.5;
  depth.timeLeft = Math.max(0, depth.timeLeft - 10);
  run.shake = 0.45;
  run.flash = 0.35;
  burst(run, depth.player.x, depth.player.y, '#fb7185', 16, 2.6);
  run.events.push('hurt');
  if (run.hearts <= 0) {
    run.screen = SCREEN_OVER;
    say(run, 'The lantern goes out…');
    run.events.push('over');
    return;
  }
  say(run, `${reason} −1 heart, −10 seconds. ${run.hearts} heart${run.hearts === 1 ? '' : 's'} left.`);
  // Spike traps knock you back to the last safe tile; a wisp hit instead
  // banishes the wisp (see moveWisps) and leaves you where you stand, briefly
  // untouchable, so a corridor ambush cannot chain hits either way.
  if (knockBack) {
    const p = depth.player;
    p.tx = depth.lastSafe.x; p.ty = depth.lastSafe.y;
    p.x = p.tx; p.y = p.ty; p.fromX = p.tx; p.fromY = p.ty; p.moveT = 1; p.path = [];
  }
}

function collectAt(run, x, y) {
  const depth = run.depth;
  for (const key of depth.keys) {
    if (!key.taken && key.x === x && key.y === y) {
      key.taken = true;
      depth.keysHeld += 1;
      addScore(run, SCORE.key, x, y, `+${SCORE.key} BRASS KEY ${depth.keysHeld}/${depth.level.keys}`);
      burst(run, x, y, '#ffd977', 20, 2.4);
      run.events.push('key');
      say(run, depth.keysHeld >= depth.level.keys
        ? 'All keys held — the exit gate is marked on your map. Run!'
        : `Brass key ${depth.keysHeld} of ${depth.level.keys}. The gate still holds.`);
    }
  }
  for (const shard of depth.shards) {
    if (!shard.taken && shard.x === x && shard.y === y) {
      shard.taken = true;
      depth.shardsHeld += 1;
      run.totalShards += 1;
      depth.combo = depth.comboTimer > 0 ? depth.combo + 1 : 1;
      depth.comboTimer = 6;
      run.bestCombo = Math.max(run.bestCombo, depth.combo);
      const points = SCORE.shard + (depth.combo - 1) * 25;
      addScore(run, points, x, y, depth.combo > 1 ? `+${points} SHARD ×${depth.combo}` : `+${points} SHARD`);
      burst(run, x, y, '#a5f3fc', 10, 1.7);
      run.events.push('shard');
    }
  }
  for (const flask of depth.oilFlasks) {
    if (!flask.taken && flask.x === x && flask.y === y) {
      flask.taken = true;
      depth.oil = Math.min(OIL_MAX, depth.oil + 45);
      addScore(run, SCORE.oil, x, y, '+45 LANTERN OIL');
      burst(run, x, y, '#fbbf24', 12, 1.8);
      run.events.push('oil');
    }
  }
  for (const pot of depth.inkPots) {
    if (!pot.taken && pot.x === x && pot.y === y) {
      pot.taken = true;
      exploreAround(run, x, y, 6);
      addScore(run, SCORE.ink, x, y, '+60 MAP INK — MAP FILLS IN');
      burst(run, x, y, '#2dd4bf', 16, 2.1);
      run.events.push('ink');
      say(run, 'Map ink! The parchment fills in around you.');
    }
  }
  for (const flare of depth.flarePickups) {
    if (!flare.taken && flare.x === x && flare.y === y) {
      flare.taken = true;
      run.flares += 1;
      addScore(run, SCORE.flarePickup, x, y, '+1 FLARE (E)');
      burst(run, x, y, '#fb923c', 12, 1.9);
      run.events.push('flare-pickup');
    }
  }
  if (x === depth.exit.x && y === depth.exit.y) {
    if (depth.keysHeld >= depth.level.keys) clearDepth(run);
    else if (depth.messageGate !== depth.steps) {
      depth.messageGate = depth.steps;
      say(run, `The exit gate is locked: ${depth.level.keys - depth.keysHeld} brass key(s) still missing.`);
      run.events.push('locked');
    }
  }
}

function clearDepth(run) {
  const depth = run.depth;
  if (depth.finished) return;
  depth.finished = true;
  const timeBonus = Math.round(depth.timeLeft) * SCORE.secondLeft;
  const heartBonus = run.hearts * SCORE.heartKept;
  depth.clearBonus = SCORE.depthCleared + timeBonus + heartBonus;
  run.score += depth.clearBonus;
  run.depthsCleared += 1;
  burst(run, depth.exit.x, depth.exit.y, '#ffd977', 42, 3.4);
  burst(run, depth.exit.x, depth.exit.y, '#2dd4bf', 30, 2.6);
  run.events.push('clear');
  run.screen = run.depthIndex >= LEVELS.length - 1 ? SCREEN_WIN : SCREEN_DEPTH_CLEAR;
  say(run, run.screen === SCREEN_WIN ? 'You mapped the whole deep!' : `${depth.level.shortName} cleared!`);
}

export function nextDepth(run) {
  if (run.screen !== SCREEN_DEPTH_CLEAR) return;
  run.hearts = START_HEARTS; // clearing a depth restores hearts and lantern
  startDepth(run, run.depthIndex + 1);
  run.screen = SCREEN_PLAY;
}

export function retryDepth(run) {
  run.hearts = START_HEARTS;
  run.score = Math.max(0, run.score - 500);
  startDepth(run, run.depthIndex);
  run.screen = SCREEN_PLAY;
  say(run, 'A fresh lantern, the same depth. −500 score.');
}

/** Mouse route: walk the shortest path through tiles the map already knows. */
export function walkToTile(run, tx, ty) {
  const depth = run.depth;
  const p = depth.player;
  const path = findPath(depth.maze, p.tx, p.ty, tx, ty,
    (x, y) => depth.explored.has(tileKey(x, y)) || (x === tx && y === ty));
  if (!path || path.length < 2) return false;
  p.path = path.slice(1);
  return true;
}

export function dropChalk(run) {
  const depth = run.depth;
  const key = tileKey(depth.player.tx, depth.player.ty);
  if (depth.chalk.has(key)) depth.chalk.delete(key);
  else {
    depth.chalk.add(key);
    burst(run, depth.player.tx, depth.player.ty, '#fff7e0', 6, 0.9);
    say(run, 'Chalk mark dropped — dead ends you have already tried stay marked.');
  }
  run.events.push('chalk');
}

export function fireFlare(run) {
  const depth = run.depth;
  if (run.flares <= 0) {
    say(run, 'No flares left. Find an orange flare pickup.');
    return false;
  }
  run.flares -= 1;
  depth.flareRing = 1;
  exploreAround(run, depth.player.tx, depth.player.ty, 7);
  for (const wisp of depth.wisps) {
    const d = Math.abs(wisp.tx - depth.player.tx) + Math.abs(wisp.ty - depth.player.ty);
    if (d <= 8) wisp.stunned = Math.max(wisp.stunned, 4);
  }
  burst(run, depth.player.x, depth.player.y, '#fb923c', 34, 4.2);
  say(run, 'Flare! Map revealed, nearby wisps stunned.');
  run.events.push('flare');
  return true;
}

function movePlayer(run, dt, input) {
  const depth = run.depth;
  const p = depth.player;
  if (p.moveT < 1) {
    const speed = p.dashing && depth.stamina > 0 ? DASH_SPEED : PLAYER_SPEED;
    p.moveT = Math.min(1, p.moveT + dt * speed);
    p.x = p.fromX + (p.tx - p.fromX) * p.moveT;
    p.y = p.fromY + (p.ty - p.fromY) * p.moveT;
    p.walkPhase += dt * speed * 2.4;
    if (p.dashing) depth.stamina = Math.max(0, depth.stamina - dt * 34);
    return;
  }
  p.x = p.tx; p.y = p.ty;
  let next = null;
  if (input.dirX !== 0 || input.dirY !== 0) {
    p.path = [];
    next = { x: p.tx + input.dirX, y: p.ty + input.dirY };
    p.facing = { x: input.dirX, y: input.dirY };
  } else if (p.path.length > 0) {
    // A clicked route pauses at the edge of raised spikes instead of walking
    // into them; steering by keyboard onto spikes remains the player's choice.
    const ahead = p.path[0];
    const trap = depth.spikes.find((s) => s.x === ahead.x && s.y === ahead.y);
    if (trap && spikesUp(trap, depth.elapsed + 0.4)) return;
    next = p.path.shift();
    p.facing = { x: Math.sign(next.x - p.tx), y: Math.sign(next.y - p.ty) };
  }
  if (!next) return;
  if (!isFloor(depth.maze, next.x, next.y)) {
    if (input.dirX !== 0 || input.dirY !== 0) run.events.push('bump');
    return;
  }
  p.fromX = p.tx; p.fromY = p.ty;
  p.tx = next.x; p.ty = next.y;
  p.moveT = 0;
  p.dashing = Boolean(input.dash && depth.stamina > 4);
  depth.steps += 1;
  run.totalSteps += 1;
  exploreAround(run, p.tx, p.ty, EXPLORE_RADIUS);
  const onSpike = depth.spikes.some((s) => s.x === p.tx && s.y === p.ty);
  if (!onSpike) depth.lastSafe = { x: p.tx, y: p.ty };
  collectAt(run, p.tx, p.ty);
}

function moveWisps(run, dt) {
  const depth = run.depth;
  const p = depth.player;
  for (const wisp of depth.wisps) {
    if (wisp.stunned > 0) {
      wisp.stunned -= dt;
      continue;
    }
    if (wisp.moveT < 1) {
      const speed = WISP_SPEED + run.depthIndex * 0.14 + (depth.oil <= 0 ? 0.35 : 0);
      wisp.moveT = Math.min(1, wisp.moveT + dt * speed);
      wisp.x = wisp.fromX + (wisp.tx - wisp.fromX) * wisp.moveT;
      wisp.y = wisp.fromY + (wisp.ty - wisp.fromY) * wisp.moveT;
    } else {
      wisp.x = wisp.tx; wisp.y = wisp.ty;
      const distToPlayer = Math.abs(wisp.tx - p.tx) + Math.abs(wisp.ty - p.ty);
      let target = null;
      // Wisps fear the lantern's face: look at one and it retreats down the
      // corridor; it only hunts from behind or the side, so a one-wide
      // corridor is a standoff you can win by facing it, never a forced hit.
      const facingWisp = distToPlayer > 0
        && (p.facing.x * Math.sign(wisp.tx - p.tx) + p.facing.y * Math.sign(wisp.ty - p.ty)) > 0
        && (wisp.tx === p.tx || wisp.ty === p.ty);
      if (distToPlayer <= 4 && facingWisp) {
        const options = floorNeighbours(depth.maze, wisp.tx, wisp.ty)
          .filter((o) => !(o.x === p.tx && o.y === p.ty));
        options.sort((a, b) => (Math.abs(b.x - p.tx) + Math.abs(b.y - p.ty))
          - (Math.abs(a.x - p.tx) + Math.abs(a.y - p.ty)));
        target = options[0] ?? null;
      } else if (distToPlayer <= 5) {
        const path = findPath(depth.maze, wisp.tx, wisp.ty, p.tx, p.ty);
        if (path && path.length > 1) target = path[1];
      }
      if (!target) {
        if (!wisp.patrol || (wisp.patrol.x === wisp.tx && wisp.patrol.y === wisp.ty)) {
          const options = floorNeighbours(depth.maze, wisp.tx, wisp.ty);
          const far = options.filter((o) => Math.abs(o.x - wisp.home.x) + Math.abs(o.y - wisp.home.y) > 2);
          wisp.patrol = (far.length ? far : options)[Math.floor(Math.abs(Math.sin(wisp.seed + depth.elapsed * 0.13)) * (far.length || options.length)) % (far.length || options.length)];
        }
        const path = wisp.patrol ? findPath(depth.maze, wisp.tx, wisp.ty, wisp.patrol.x, wisp.patrol.y) : null;
        if (path && path.length > 1) target = path[1];
      }
      if (target) {
        wisp.fromX = wisp.tx; wisp.fromY = wisp.ty;
        wisp.tx = target.x; wisp.ty = target.y;
        wisp.moveT = 0;
      }
    }
    const dx = wisp.x - p.x;
    const dy = wisp.y - p.y;
    if (dx * dx + dy * dy < 0.20) {
      hurt(run, 'A wisp caught you!');
      wisp.tx = wisp.home.x; wisp.ty = wisp.home.y;
      wisp.x = wisp.tx; wisp.y = wisp.ty; wisp.fromX = wisp.tx; wisp.fromY = wisp.ty; wisp.moveT = 1;
    }
  }
}

export function spikesUp(spike, elapsed) {
  return ((elapsed / 2.4 + spike.phase) % 1) < 0.45;
}

/** Advance the whole run by dt seconds under `input` {dirX, dirY, dash}. */
export function stepRun(run, dt, input = { dirX: 0, dirY: 0, dash: false }) {
  const depth = run.depth;
  run.events = [];
  if (run.messageTime > 0) run.messageTime -= dt;
  run.shake = Math.max(0, run.shake - dt);
  run.flash = Math.max(0, run.flash - dt);
  depth.flareRing = Math.max(0, depth.flareRing - dt * 0.8);
  for (const particle of depth.particles) {
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 2.4 * dt;
  }
  depth.particles = depth.particles.filter((p) => p.life > 0);
  for (const floaterItem of depth.floaters) {
    floaterItem.life -= dt;
    floaterItem.y -= dt * 0.55;
  }
  depth.floaters = depth.floaters.filter((f) => f.life > 0);
  if (run.screen !== SCREEN_PLAY) return run.events;

  depth.elapsed += dt;
  run.totalTime += dt;
  depth.timeLeft -= dt;
  depth.oil = Math.max(0, depth.oil - OIL_DRAIN_PER_SECOND * dt);
  depth.stamina = Math.min(100, depth.stamina + dt * (input.dash ? 4 : 22));
  if (depth.comboTimer > 0) {
    depth.comboTimer -= dt;
    if (depth.comboTimer <= 0) depth.combo = 0;
  }
  if (depth.player.invulnerable > 0) depth.player.invulnerable -= dt;
  if (depth.timeLeft <= 0) {
    depth.timeLeft = 0;
    run.screen = SCREEN_OVER;
    say(run, 'Time ran out in the dark…');
    run.events.push('over');
    return run.events;
  }
  movePlayer(run, dt, input);
  if (run.screen === SCREEN_PLAY) moveWisps(run, dt);
  for (const spike of depth.spikes) {
    if (spike.x === depth.player.tx && spike.y === depth.player.ty && spikesUp(spike, depth.elapsed)) {
      hurt(run, 'Spike trap!', true);
    }
  }
  return run.events;
}

export function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export function gradeFor(run) {
  if (run.depthsCleared >= LEVELS.length && run.totalTime < 420) return 'S — Master Cartographer';
  if (run.depthsCleared >= LEVELS.length) return 'A — Lantern Keeper';
  if (run.depthsCleared >= 3) return 'B — Deep Walker';
  if (run.depthsCleared >= 1) return 'C — Gate Finder';
  return 'D — Still in the dark';
}
