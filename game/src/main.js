// Lantern Deep — boot, game loop and screen flow. One canvas, fixed-step
// simulation, keyboard + mouse, procedural sound, no network, no assets:
// every wall, wisp and parchment line is drawn by this game's own code.

import { ensureAudio, footstep, playEvent, startDrone, toggleMute } from './audio.js';
import { STEP, VIEW } from './config.js';
import { createInput } from './input.js';
import { drawBottomBar, drawScreenOverlay, drawSidePanel, drawTopBar } from './panels.js';
import { drawMaze } from './render.js';
import { stageShot } from './shots.js';
import {
  createRun, dropChalk, fireFlare, nextDepth, retryDepth, say, SCREEN_DEPTH_CLEAR,
  SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN, startDepth, stepRun, walkToTile,
} from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed')) || 20261212;

let run = shotName ? stageShot(shotName, seed) : createRun(seed);
let paused = false;
let lastSteps = run.depth.steps;
let announcedScreen = '';

function announce(text) {
  if (statusLine) statusLine.textContent = text;
}

function confirm() {
  ensureAudio();
  if (run.screen === SCREEN_TITLE) {
    run.screen = SCREEN_PLAY;
    startDrone(run.depthIndex);
    announce(`${run.depth.level.name}. Find the brass keys, then the exit gate.`);
  } else if (run.screen === SCREEN_DEPTH_CLEAR) {
    nextDepth(run);
    startDrone(run.depthIndex);
    announce(`${run.depth.level.name}.`);
  } else if (run.screen === SCREEN_OVER) {
    retryDepth(run);
    startDrone(run.depthIndex);
  } else if (run.screen === SCREEN_WIN) {
    run = createRun(seed + Math.floor(Math.random() * 100000));
    run.screen = SCREEN_PLAY;
    startDrone(0);
  }
}

const input = createInput(canvas, {
  isPlaying: () => run.screen === SCREEN_PLAY && !paused,
  currentDepth: () => run.depth,
  onAnyKey: () => ensureAudio(),
  onConfirm: confirm,
  onWalkTo: (tx, ty) => {
    if (!walkToTile(run, tx, ty)) say(run, 'That tile is not on your map yet — explore toward it first.');
  },
  onFlare: () => { if (run.screen === SCREEN_PLAY) fireFlare(run); },
  onChalk: () => { if (run.screen === SCREEN_PLAY) dropChalk(run); },
  onMute: () => say(run, toggleMute() ? 'Sound off.' : 'Sound on.'),
  onPause: () => {
    if (run.screen === SCREEN_PLAY) {
      paused = !paused;
      say(run, paused ? 'Paused. Press P to keep mapping.' : 'Back into the maze.');
    }
  },
  onRestart: () => {
    if (run.screen === SCREEN_PLAY || run.screen === SCREEN_OVER) {
      retryDepth(run);
      paused = false;
    }
  },
});

function draw(time) {
  ctx.fillStyle = '#070a13';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawTopBar(ctx, run, time);
  drawMaze(ctx, run, time);
  drawSidePanel(ctx, run, time);
  drawBottomBar(ctx, run);
  if (paused && run.screen === SCREEN_PLAY) {
    ctx.fillStyle = 'rgba(5,8,16,0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#ffd977';
    ctx.font = '900 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('⏸ PAUSED', VIEW.width / 2, VIEW.height / 2);
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillStyle = '#fff7e0';
    ctx.fillText('The lantern waits. Press P to continue.', VIEW.width / 2, VIEW.height / 2 + 36);
    ctx.textAlign = 'left';
  }
  drawScreenOverlay(ctx, run, time);
}

if (shotName) {
  // Screenshot scenes: one fixed frame, drawn once at a settled moment.
  draw(12.5);
  document.title = `Lantern Deep — ${shotName}`;
} else {
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!paused) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        const events = stepRun(run, STEP, input);
        for (const event of events) playEvent(event);
        accumulator -= STEP;
      }
      if (run.depth.steps !== lastSteps) {
        lastSteps = run.depth.steps;
        if (run.screen === SCREEN_PLAY) footstep(run.depth.player.dashing);
      }
      if (run.screen !== announcedScreen) {
        announcedScreen = run.screen;
        if (run.screen === SCREEN_DEPTH_CLEAR) announce('Depth cleared. Press Enter for the next depth.');
        if (run.screen === SCREEN_OVER) announce('Game over. Press Enter to retry this depth.');
        if (run.screen === SCREEN_WIN) announce('You mapped the whole deep. Press Enter to play again.');
      }
    }
    draw(now / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Exposed for local playtesting; the game itself never reads it back.
window.__lanternDeep = { get run() { return run; }, startDepth, stepRun };
