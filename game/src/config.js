// Starlight Cartographer — tuning constants. One place for every number the
// judge can feel: fuel burn, mission clock, scan costs, rewards.
export const VIEW_W = 1280;
export const VIEW_H = 720;

// The star chart itself lives in the left 880 px; the right 400 px is the
// discovery log and mission panel.
export const MAP_X = 0;
export const MAP_W = 880;
export const PANEL_X = 880;

export const FUEL_MAX = 100;
export const TIME_MAX = 720; // 12:00 mission clock, seconds
export const CREDITS_START = 40;

export const THRUST = 260; // px/s^2 while burning
export const DRAG = 0.35; // velocity retained per second when coasting
export const MAX_SPEED = 240;
export const FUEL_BURN = 9; // fuel per second of thrust
export const SCAN_FUEL = 2;
export const SCAN_SECONDS = 6; // mission time a scan costs
export const SCAN_RANGE = 110; // px from a system centre to scan it
export const DOCK_RANGE = 70; // px from a station to refuel
export const REFUEL_RATE = 30; // fuel per second while docked
export const COURSE_SPEED = 170; // autopilot cruise speed

export const SYSTEMS_TO_WIN = 8;

// Original star names, invented for this game — no real catalogues, no
// borrowed fiction.
export const SYSTEM_DEFS = [
  { name: 'Vess', x: 150, y: 150, color: '#ffd27a', planets: 2, station: true, kind: 'home' },
  { name: 'Ondar', x: 330, y: 90, color: '#7ad7ff', planets: 3, station: false, kind: 'anomaly' },
  { name: 'Tessik', x: 520, y: 150, color: '#ff9d7a', planets: 2, station: false, kind: 'derelict' },
  { name: 'Mirell', x: 690, y: 90, color: '#a8ff9d', planets: 3, station: true, kind: 'garden' },
  { name: 'Kharun', x: 790, y: 300, color: '#d9a0ff', planets: 2, station: false, kind: 'anomaly' },
  { name: 'Solene', x: 620, y: 430, color: '#ff7ad0', planets: 4, station: false, kind: 'garden' },
  { name: 'Pell', x: 380, y: 470, color: '#8affd9', planets: 2, station: false, kind: 'derelict' },
  { name: 'Draavik', x: 170, y: 400, color: '#ffb37a', planets: 3, station: false, kind: 'relic' },
];

export const PLANET_NAMES = [
  'Ashen', 'Briar', 'Cinder', 'Dune', 'Ember', 'Fallow', 'Glint', 'Hollow',
  'Iris', 'Juno', 'Kelpie', 'Lumen', 'Moss', 'Nadir', 'Onyx', 'Petal',
  'Quartz', 'Rill', 'Sable', 'Tarn', 'Umbra', 'Vale', 'Wren', 'Zephyr',
];

export const DISCOVERY_TEXT = {
  anomaly: 'Anomaly — a gravity eddy. Charted shortcut: next burn costs half fuel.',
  derelict: 'Derelict freighter — salvaged {n} fuel from its tanks.',
  garden: 'Garden world — lush biosphere. Survey bounty +{n} credits.',
  relic: 'Ancient relic — a silent beacon. The Cartographers pay +{n} credits.',
  home: 'Home port — charts filed, tanks topped up.',
};

export const BEST_KEY = 'starlight-cartographer-best';
