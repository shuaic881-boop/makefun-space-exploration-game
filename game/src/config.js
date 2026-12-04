// Starlight Surveyor — every tuning number, colour and planet in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const BEST_KEY = 'starlight-surveyor.best';

export const SHIP = {
  radius: 14,
  thrust: 340,
  drag: 0.55,
  maxSpeed: 320,
  fuelBurn: 7,
  scanRange: 240,
  scanRangeUpgraded: 400,
  scanSeconds: 1.2,
  landDistance: 96,
};

export const MISSION = {
  timeSeconds: 420,
  fuelMax: 100,
  hullMax: 3,
  refuelRate: 30,
  dockDistance: 70,
  surveyBonus: 150,
  sampleValue: 60,
  upgradeAfter: 3,
};

export const ROVER = {
  width: 34,
  height: 20,
  speed: 260,
  jump: 420,
  gravity: 900,
  groundY: 620,
  samples: 3,
};

// Six worlds, each with its own look, resource and payout. Positions are fixed
// so the map reads the same every run; the seed only varies stars, asteroids
// and sample spots, which keeps screenshots repeatable.
export const PLANETS = [
  { id: 'ember', name: 'Emberfall', kind: 'lava world', colour: '#e8632c', dark: '#7a2a10', resource: 'Magma crystal', unit: 'crystals', value: 120, x: 235, y: 175, radius: 38 },
  { id: 'tide', name: 'Tidewater', kind: 'ocean world', colour: '#2f9be8', dark: '#0e4d7d', resource: 'Water ice', unit: 'tonnes', value: 90, x: 830, y: 165, radius: 44 },
  { id: 'verdant', name: 'Verdant', kind: 'jungle world', colour: '#4fbf5a', dark: '#1d5c2a', resource: 'Bio samples', unit: 'samples', value: 110, x: 830, y: 520, radius: 40 },
  { id: 'frost', name: 'Frostbite', kind: 'ice world', colour: '#8fd8e8', dark: '#3d7d92', resource: 'Helium-3', unit: 'canisters', value: 140, x: 215, y: 545, radius: 42 },
  { id: 'dust', name: 'Dustfall', kind: 'desert world', colour: '#d9a441', dark: '#7d5a1e', resource: 'Rare metals', unit: 'ingots', value: 100, x: 640, y: 148, radius: 34 },
  { id: 'halo', name: 'Halo', kind: 'ringed giant', colour: '#a78bda', dark: '#4e3a7d', resource: 'Xenocrystal', unit: 'shards', value: 160, x: 640, y: 605, radius: 52, ring: true },
];

export const STATION = { name: 'Beacon-9', x: 640, y: 360, radius: 26 };

export const ASTEROIDS = { count: 9, minRadius: 10, maxRadius: 22, maxSpeed: 34 };

export const PALETTE = {
  backdrop: '#070b1a',
  star: '#dfe8ff',
  panel: 'rgba(10, 16, 36, 0.82)',
  panelEdge: '#2c3d66',
  text: '#eef2ff',
  muted: '#9aa8c7',
  gold: '#f2c94c',
  fuel: '#4fc3f7',
  danger: '#e5534b',
  good: '#4fbf5a',
  ship: '#ffd166',
  scan: '#7df9d4',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
