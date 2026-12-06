// Scanning: what a system gives up when you get close and hold still enough
// to look. A scan costs fuel and mission time, and its discovery changes the
// next move — an anomaly halves the next burn, a derelict refills the tanks,
// a garden world or relic pays credits.
import { SCAN_FUEL, SCAN_SECONDS, SCAN_RANGE, DISCOVERY_TEXT } from './config.js';

export function nearestUncharted(world, x, y) {
  let best = null;
  let bestDist = SCAN_RANGE;
  for (const s of world.systems) {
    if (s.charted) continue;
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return best;
}

export function scanSystem(world, system) {
  if (!system || system.charted) return null;
  if (world.fuel < SCAN_FUEL) return { error: 'Not enough fuel to scan.' };
  world.fuel -= SCAN_FUEL;
  world.timeLeft -= SCAN_SECONDS;
  system.charted = true;
  world.charted += 1;

  let text = DISCOVERY_TEXT[system.kind] ?? 'Charted.';
  let tone = 'good';
  if (system.kind === 'anomaly') {
    world.shortcut = true;
    text = DISCOVERY_TEXT.anomaly;
  } else if (system.kind === 'derelict') {
    const gain = 25;
    world.fuel = Math.min(100, world.fuel + gain);
    text = DISCOVERY_TEXT.derelict.replace('{n}', String(gain));
  } else if (system.kind === 'garden') {
    const gain = 60;
    world.credits += gain;
    text = DISCOVERY_TEXT.garden.replace('{n}', String(gain));
  } else if (system.kind === 'relic') {
    const gain = 90;
    world.credits += gain;
    text = DISCOVERY_TEXT.relic.replace('{n}', String(gain));
  } else if (system.kind === 'home') {
    text = DISCOVERY_TEXT.home;
  }
  const entry = `${system.name}: ${text}`;
  return { system, text: entry, tone };
}
