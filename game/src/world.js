// The world: eight systems on one chart, the ship, fuel, the mission clock,
// credits, and the win/lose conditions. Everything the renderer paints and
// the input acts on lives here.
import {
  FUEL_MAX, TIME_MAX, CREDITS_START, SYSTEM_DEFS, SYSTEMS_TO_WIN,
  PLANET_NAMES, DOCK_RANGE, REFUEL_RATE, SCAN_RANGE,
} from './config.js';
import { createShip, shipStep, shipThrust } from './ship.js';
import { createLog, logAdd } from './log.js';
import { scanSystem, nearestUncharted } from './scan.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSE = 'lose';

export function createWorld(random) {
  const usedNames = new Set();
  const systems = SYSTEM_DEFS.map((def) => {
    const planets = [];
    for (let i = 0; i < def.planets; i++) {
      let name = random.pick(PLANET_NAMES);
      while (usedNames.has(name)) name = random.pick(PLANET_NAMES);
      usedNames.add(name);
      planets.push({
        name,
        orbit: 34 + i * 20 + random.int(0, 8),
        size: 5 + random.int(0, 6),
        hue: random.int(0, 360),
        angle: random.next() * Math.PI * 2,
        speed: 0.15 + random.next() * 0.35,
      });
    }
    return { ...def, planets, charted: false, scannedAt: null };
  });

  // A seeded starfield behind the chart, fixed per seed.
  const stars = [];
  for (let i = 0; i < 220; i++) {
    stars.push({
      x: random.next() * 880,
      y: random.next() * 720,
      r: 0.5 + random.next() * 1.4,
      tw: random.next() * Math.PI * 2,
    });
  }

  const home = systems[0];
  return {
    systems,
    stars,
    ship: createShip(home.x + 60, home.y + 40),
    fuel: FUEL_MAX,
    timeLeft: TIME_MAX,
    credits: CREDITS_START,
    charted: 0,
    toWin: SYSTEMS_TO_WIN,
    log: createLog(),
    shortcut: false, // an anomaly halves the NEXT burn only
    docked: false,
    scanFlash: null, // {x, y, t} expanding ring after a scan
    elapsed: 0,
    over: null, // 'win' | 'fuel' | 'time' | null
    best: 0,
  };
}

export function startMission(world) {
  world.log.entries.length = 0;
  logAdd(world.log, 'Mission start — chart all 8 systems before the clock runs out.', 'info');
  logAdd(world.log, 'Vess is home port. Refuel at any station (gold ring).', 'info');
}

export function worldUpdate(world, input, dt) {
  if (world.over) return;
  world.elapsed += dt;
  world.timeLeft -= dt;

  // Manual thrust; a shortcut halves this burn's fuel cost.
  let dx = 0;
  let dy = 0;
  if (input.up) dy -= 1;
  if (input.down) dy += 1;
  if (input.left) dx -= 1;
  if (input.right) dx += 1;
  if (dx !== 0 || dy !== 0) {
    let spent = shipThrust(world.ship, dx, dy, dt, world.fuel);
    if (spent > 0 && world.shortcut) {
      spent /= 2;
      world.shortcut = false;
      logAdd(world.log, 'Shortcut spent — the eddy carried you half the way.', 'good');
    }
    world.fuel = Math.max(0, world.fuel - spent);
  }
  shipStep(world.ship, dt);

  // Docking: parked at a station refuels, free.
  const station = world.systems.find(
    (s) => s.station && Math.hypot(s.x - world.ship.x, s.y - world.ship.y) < DOCK_RANGE,
  );
  world.docked = Boolean(station);
  if (station && world.fuel < FUEL_MAX) {
    world.fuel = Math.min(FUEL_MAX, world.fuel + REFUEL_RATE * dt);
  }

  // Orbit the planets slowly so the map feels alive.
  for (const s of world.systems) {
    for (const p of s.planets) p.angle += p.speed * dt;
  }
  if (world.scanFlash) {
    world.scanFlash.t += dt * 2.4;
    if (world.scanFlash.t > 1) world.scanFlash = null;
  }

  if (world.charted >= world.toWin) {
    world.over = 'win';
  } else if (world.fuel <= 0 && Math.hypot(world.ship.vx, world.ship.vy) < 4 && !world.docked) {
    world.over = 'fuel';
  } else if (world.timeLeft <= 0) {
    world.over = 'time';
  }
}

export function worldScan(world) {
  const target = nearestUncharted(world, world.ship.x, world.ship.y);
  if (!target) {
    logAdd(world.log, 'Nothing uncharted in scan range — fly closer to a dim star.', 'warn');
    return;
  }
  const result = scanSystem(world, target);
  if (result?.error) {
    logAdd(world.log, result.error, 'warn');
    return;
  }
  world.scanFlash = { x: target.x, y: target.y, t: 0 };
  logAdd(world.log, result.text, result.tone);
}

export function worldSetCourse(world, x, y) {
  // Click a system to fly there; click empty space to fly to that point.
  const system = world.systems.find((s) => Math.hypot(s.x - x, s.y - y) < 46);
  if (system) {
    world.ship.course = { x: system.x, y: system.y };
    logAdd(world.log, `Course set — ${system.name}${system.charted ? ' (charted)' : ''}.`, 'info');
  } else if (x < 880) {
    world.ship.course = { x, y };
  }
}

export function scanHint(world) {
  const target = nearestUncharted(world, world.ship.x, world.ship.y);
  return target ? `Press E / click SCAN — ${target.name} in range` : 'Fly to a dim star, then scan (E)';
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export { SCAN_RANGE };
