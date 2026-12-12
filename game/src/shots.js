// Lantern Deep — screenshot scenes behind ?shot=cover|archive|hollow|win.
// Every scene is played forward through the real rules by an autopilot that
// walks shortest paths to keys, shards and the exit, so each frame is a moment
// a real run passes through: map filled by walking, clock and steps counted.

import { STEP } from './config.js';
import { findPath } from './maze.js';
import {
  createRun, dropChalk, fireFlare, nextDepth, say, SCREEN_DEPTH_CLEAR, SCREEN_PLAY,
  SCREEN_WIN, startDepth, stepRun,
} from './world.js';

const IDLE = { dirX: 0, dirY: 0, dash: false };
const DASH = { dirX: 0, dirY: 0, dash: true };

function safePath(depth, tx, ty) {
  // Route around spike traps where a way round exists, as a player would.
  const spiked = new Set(depth.spikes.map((s) => `${s.x},${s.y}`));
  return findPath(depth.maze, depth.player.tx, depth.player.ty, tx, ty,
    (x, y) => !spiked.has(`${x},${y}`) || (x === tx && y === ty))
    ?? findPath(depth.maze, depth.player.tx, depth.player.ty, tx, ty);
}

function walkAutopilot(run, tx, ty, maxSeconds = 90) {
  const depth = run.depth;
  const path = safePath(depth, tx, ty);
  if (!path || path.length < 2) return;
  depth.player.path = path.slice(1);
  const limit = Math.floor(maxSeconds / STEP);
  for (let i = 0; i < limit; i += 1) {
    // A real player flares a wisp that gets close; so does the autopilot.
    const p = depth.player;
    if (run.flares > 0 && depth.wisps.some((w) => w.stunned <= 0
      && Math.abs(w.tx - p.tx) + Math.abs(w.ty - p.ty) <= 3)) fireFlare(run);
    stepRun(run, STEP, DASH);
    if (run.screen !== SCREEN_PLAY) return;
    if (depth.player.path.length === 0 && depth.player.moveT >= 1) {
      if (depth.player.tx === tx && depth.player.ty === ty) return;
      const replan = safePath(depth, tx, ty); // knocked back: route again
      if (!replan || replan.length < 2) return;
      depth.player.path = replan.slice(1);
    }
  }
}

function nearestShard(run) {
  const depth = run.depth;
  let best = null;
  let bestLen = Infinity;
  for (const shard of depth.shards) {
    if (shard.taken) continue;
    const path = findPath(depth.maze, depth.player.tx, depth.player.ty, shard.x, shard.y);
    if (path && path.length < bestLen) { bestLen = path.length; best = shard; }
  }
  return best;
}

function collectKeysAndShards(run, shardStops) {
  const depth = run.depth;
  for (const key of depth.keys) {
    if (!key.taken) walkAutopilot(run, key.x, key.y);
    if (run.screen !== SCREEN_PLAY) return;
  }
  for (let i = 0; i < shardStops; i += 1) {
    const shard = nearestShard(run);
    if (!shard) return;
    walkAutopilot(run, shard.x, shard.y);
    if (run.screen !== SCREEN_PLAY) return;
  }
}

function settle(run, seconds) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) stepRun(run, STEP, IDLE);
}

/** Stage a named scene and return the run ready to draw. */
export function stageShot(name, seed = 20261212) {
  const run = createRun(seed);
  run.screen = SCREEN_PLAY;
  if (name === 'archive') {
    // Depth 2: keys in hand, chalk on a dead end, flare just fired at the wisps.
    startDepth(run, 1);
    run.score = 2450;
    run.depthsCleared = 1;
    collectKeysAndShards(run, 4);
    dropChalk(run);
    const shard = nearestShard(run);
    if (shard) walkAutopilot(run, shard.x, shard.y);
    settle(run, 1.6);
    fireFlare(run);
    settle(run, 0.35);
    return run;
  }
  if (name === 'hollow') {
    // Depth 4: crystal dark, mid-dash toward a shard with spikes and wisps near.
    startDepth(run, 3);
    run.score = 8930;
    run.depthsCleared = 3;
    collectKeysAndShards(run, 5);
    const shard = nearestShard(run);
    if (shard) {
      const depth = run.depth;
      const path = findPath(depth.maze, depth.player.tx, depth.player.ty, shard.x, shard.y);
      if (path && path.length > 6) {
        depth.player.path = path.slice(1);
        for (let i = 0; i < 150; i += 1) stepRun(run, STEP, { dirX: 0, dirY: 0, dash: true });
      }
    }
    settle(run, 1.1);
    say(run, 'Crystal Hollow — wisps fear your lantern’s face. Face them down.');
    return run;
  }
  if (name === 'win') {
    // The whole run, played depth by depth to the victory screen.
    for (let depthIndex = 0; depthIndex < 5; depthIndex += 1) {
      collectKeysAndShards(run, depthIndex === 0 ? 3 : 1);
      const depth = run.depth;
      walkAutopilot(run, depth.exit.x, depth.exit.y, 120);
      if (run.screen === SCREEN_DEPTH_CLEAR) nextDepth(run);
      if (run.screen === SCREEN_WIN) break;
    }
    settle(run, 0.4);
    return run;
  }
  // cover: Depth 1 with both keys held, standing before the open exit gate,
  // map well filled, shards collected, clock and steps honestly counted.
  collectKeysAndShards(run, 5);
  const depth = run.depth;
  const path = findPath(depth.maze, depth.player.tx, depth.player.ty, depth.exit.x, depth.exit.y);
  if (path && path.length > 4) {
    const stand = path[path.length - 4];
    walkAutopilot(run, stand.x, stand.y);
    depth.player.facing = {
      x: Math.sign(depth.exit.x - depth.player.tx),
      y: Math.sign(depth.exit.y - depth.player.ty),
    };
    if (depth.player.facing.x === 0 && depth.player.facing.y === 0) depth.player.facing = { x: 1, y: 0 };
  }
  settle(run, 1.8);
  say(run, 'All keys held — the EXIT gate is open and marked on your map. Run!');
  return run;
}
