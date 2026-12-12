// Lantern Deep — keyboard and mouse. WASD/arrows steer (the most recent key
// wins, so corners feel instant), Shift dashes, E fires a flare, C chalks the
// tile, and clicking a mapped tile walks the shortest known route there.
// Right-click chalks too. Enter/click advances title and result screens.

import { MAZE_VIEW } from './config.js';
import { computeCamera, screenToTile } from './render.js';

const KEY_DIRS = {
  ArrowUp: { x: 0, y: -1 }, KeyW: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 }, KeyS: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 }, KeyA: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 }, KeyD: { x: 1, y: 0 },
};

export function createInput(canvas, handlers) {
  const held = [];
  const input = { dirX: 0, dirY: 0, dash: false };

  function refreshDirection() {
    const last = held[held.length - 1];
    const dir = last ? KEY_DIRS[last] : { x: 0, y: 0 };
    input.dirX = dir.x;
    input.dirY = dir.y;
  }

  window.addEventListener('keydown', (event) => {
    if (KEY_DIRS[event.code]) {
      event.preventDefault();
      if (!held.includes(event.code)) held.push(event.code);
      refreshDirection();
      handlers.onAnyKey?.();
    } else if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
      input.dash = true;
    } else if (event.code === 'Enter' || event.code === 'Space') {
      event.preventDefault();
      handlers.onConfirm?.();
    } else if (event.code === 'KeyE' || event.code === 'KeyF') {
      handlers.onFlare?.();
    } else if (event.code === 'KeyC' || event.code === 'KeyX') {
      handlers.onChalk?.();
    } else if (event.code === 'KeyM') {
      handlers.onMute?.();
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      handlers.onPause?.();
    } else if (event.code === 'KeyR') {
      handlers.onRestart?.();
    }
  });
  window.addEventListener('keyup', (event) => {
    const index = held.indexOf(event.code);
    if (index >= 0) held.splice(index, 1);
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') input.dash = false;
    refreshDirection();
  });
  window.addEventListener('blur', () => {
    held.length = 0;
    input.dash = false;
    refreshDirection();
  });

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    const point = canvasPoint(event);
    handlers.onAnyKey?.();
    if (event.button === 2) {
      handlers.onChalk?.();
      return;
    }
    if (handlers.isPlaying?.()) {
      const inMaze = point.x >= MAZE_VIEW.x && point.x <= MAZE_VIEW.x + MAZE_VIEW.width
        && point.y >= MAZE_VIEW.y && point.y <= MAZE_VIEW.y + MAZE_VIEW.height;
      if (inMaze) {
        const camera = computeCamera(handlers.currentDepth());
        const tile = screenToTile(camera, point.x, point.y);
        handlers.onWalkTo?.(tile.x, tile.y);
        return;
      }
    }
    handlers.onConfirm?.();
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  return input;
}
