// The five depths of Lantern Deep. Each depth is a fresh maze with its own
// palette, size, clock and hazards: deeper means bigger, darker and less forgiving.

export const LEVELS = [
  {
    name: 'Depth 1 · The Mossy Gatehouse',
    shortName: 'Mossy Gatehouse',
    cellsWide: 15, cellsHigh: 11, keys: 2, wisps: 1, spikes: 0,
    shards: 14, oilFlasks: 2, inkPots: 1, flarePickups: 1,
    timeLimit: 150, braid: 0.10, darkness: 0.55,
    theme: {
      floorA: '#2e4a3a', floorB: '#27402f', floorLine: '#1d3125',
      wall: '#5b6e5a', wallTop: '#7d927a', wallDark: '#3c4c3e', mortar: '#2c3a2f',
      accent: '#8fd07a', glow: '#ffd977', decor: 'moss', fog: 'rgba(6,18,12,',
    },
  },
  {
    name: 'Depth 2 · The Flooded Archive',
    shortName: 'Flooded Archive',
    cellsWide: 17, cellsHigh: 12, keys: 2, wisps: 2, spikes: 4,
    shards: 18, oilFlasks: 2, inkPots: 2, flarePickups: 1,
    timeLimit: 165, braid: 0.12, darkness: 0.62,
    theme: {
      floorA: '#24455e', floorB: '#1d3a4f', floorLine: '#142b3c',
      wall: '#4a6a86', wallTop: '#6d93b3', wallDark: '#30485e', mortar: '#22384c',
      accent: '#5fd4e8', glow: '#ffe9a3', decor: 'puddle', fog: 'rgba(4,14,24,',
    },
  },
  {
    name: 'Depth 3 · The Ember Vault',
    shortName: 'Ember Vault',
    cellsWide: 19, cellsHigh: 13, keys: 3, wisps: 2, spikes: 8,
    shards: 22, oilFlasks: 3, inkPots: 1, flarePickups: 2,
    timeLimit: 180, braid: 0.13, darkness: 0.68,
    theme: {
      floorA: '#4a2c28', floorB: '#3f2521', floorLine: '#2c1916',
      wall: '#7a4a3c', wallTop: '#a06a52', wallDark: '#523026', mortar: '#3a211a',
      accent: '#ff9a4d', glow: '#ffd977', decor: 'ember', fog: 'rgba(20,6,4,',
    },
  },
  {
    name: 'Depth 4 · The Crystal Hollow',
    shortName: 'Crystal Hollow',
    cellsWide: 21, cellsHigh: 14, keys: 3, wisps: 3, spikes: 10,
    shards: 26, oilFlasks: 3, inkPots: 2, flarePickups: 2,
    timeLimit: 200, braid: 0.14, darkness: 0.74,
    theme: {
      floorA: '#352a52', floorB: '#2c2247', floorLine: '#1f1836',
      wall: '#5d4d8f', wallTop: '#8573bd', wallDark: '#3e3266', mortar: '#2a2148',
      accent: '#c4a5ff', glow: '#a5f3fc', decor: 'crystal', fog: 'rgba(10,6,26,',
    },
  },
  {
    name: 'Depth 5 · The Star Observatory',
    shortName: 'Star Observatory',
    cellsWide: 23, cellsHigh: 15, keys: 3, wisps: 4, spikes: 12,
    shards: 30, oilFlasks: 3, inkPots: 2, flarePickups: 2,
    timeLimit: 225, braid: 0.15, darkness: 0.80,
    theme: {
      floorA: '#1e2a4a', floorB: '#18223d', floorLine: '#101830',
      wall: '#46598c', wallTop: '#6a82bd', wallDark: '#2c3a61', mortar: '#1e2a48',
      accent: '#ffd977', glow: '#fff3c4', decor: 'star', fog: 'rgba(3,6,18,',
    },
  },
];
