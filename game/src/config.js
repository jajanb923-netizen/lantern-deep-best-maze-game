// Lantern Deep — shared layout, timing and balance constants.
// The whole game is drawn on one 1280x800 canvas: a maze viewport on the left,
// the cartographer's panel (filling map + counted run) on the right.

export const VIEW = { width: 1280, height: 800 };
export const TILE = 40;
export const MAZE_VIEW = { x: 16, y: 78, width: 856, height: 640 };
export const PANEL = { x: 888, y: 78, width: 376, height: 640 };
export const TOP_BAR = { x: 0, y: 0, width: 1280, height: 64 };
export const BOTTOM_BAR = { x: 0, y: 730, width: 1280, height: 70 };

export const STEP = 1 / 60;
export const PLAYER_SPEED = 6.2; // tiles per second
export const DASH_SPEED = 10.5;
export const WISP_SPEED = 1.72;
export const EXPLORE_RADIUS = 3;
export const START_HEARTS = 3;
export const START_FLARES = 2;
export const OIL_MAX = 100;
export const OIL_DRAIN_PER_SECOND = 0.55;
export const SCORE = {
  shard: 100,
  key: 250,
  oil: 40,
  ink: 60,
  flarePickup: 60,
  chalkBonus: 0,
  depthCleared: 1000,
  secondLeft: 10,
  heartKept: 300,
};
export const COLOURS = {
  ink: '#10131f',
  parchment: '#f2dfae',
  parchmentDark: '#d9bd7f',
  brass: '#e8b34b',
  brassBright: '#ffd977',
  teal: '#2dd4bf',
  rose: '#fb7185',
  paper: '#fff7e0',
  muted: '#a8b2c8',
};
