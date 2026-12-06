// Screenshot staging: ?shot=cover|scan|discovery|win (with &seed=N) stages a
// real mid-game state from the game's own world, paints it twice and sets
// window.__shotReady so the screenshot script knows the frame is settled.
// Nothing here is composited — every pixel comes from the game code.
import { scanSystem } from './scan.js';
import { logAdd } from './log.js';
import { SCREEN_PLAY, SCREEN_WIN, SCREEN_LOSE } from './world.js';

function chart(world, idx, logText) {
  const s = world.systems[idx];
  const result = scanSystem(world, s);
  // scanSystem returns the discovery text but never logs it; stage the log
  // line here so the panel tells the same story as the chart.
  if (result && logText) logAdd(world.log, logText, 'good');
}

export function stageShot(name, world) {
  world.elapsed = 42;
  if (name === 'cover') {
    // Mid-flight: three systems charted, ship burning toward Mirell, log full.
    chart(world, 0, 'Vess: Home port — charts filed, tanks topped up.');
    chart(world, 1, 'Ondar: Anomaly — a gravity eddy. Charted shortcut: next burn costs half fuel.');
    chart(world, 2, 'Tessik: Derelict freighter — salvaged 25 fuel from its tanks.');
    world.ship.x = 560;
    world.ship.y = 210;
    world.ship.vx = 150;
    world.ship.vy = -40;
    world.ship.angle = -0.4;
    world.ship.thrusting = true;
    world.ship.course = { x: 690, y: 90 };
    world.fuel = 62;
    world.timeLeft = 486;
    world.credits = 100;
    world.shortcut = true;
    logAdd(world.log, 'Course set — Mirell (garden world reported).', 'info');
    return { screen: SCREEN_PLAY };
  }
  if (name === 'scan') {
    // Ship parked in scan range of Solene, scan flash mid-bloom.
    chart(world, 0, 'Vess: Home port — charts filed, tanks topped up.');
    chart(world, 3, 'Mirell: Garden world — lush biosphere. Survey bounty +60 credits.');
    chart(world, 4, 'Kharun: Anomaly — a gravity eddy. Charted shortcut: next burn costs half fuel.');
    const target = world.systems[5];
    const result = scanSystem(world, target);
    if (result) logAdd(world.log, 'Solene: Garden world — lush biosphere. Survey bounty +60 credits.', 'good');
    world.ship.x = target.x - 70;
    world.ship.y = target.y + 55;
    world.ship.angle = 0.6;
    world.scanFlash = { x: target.x, y: target.y, t: 0.35 };
    world.fuel = 74;
    world.timeLeft = 402;
    world.credits = 160;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'discovery') {
    // Derelict salvage at Pell, fuel topped back up, log telling the story.
    chart(world, 0, 'Vess: Home port — charts filed, tanks topped up.');
    chart(world, 1, 'Ondar: Anomaly — a gravity eddy. Charted shortcut: next burn costs half fuel.');
    chart(world, 3, 'Mirell: Garden world — lush biosphere. Survey bounty +60 credits.');
    chart(world, 5, 'Solene: Garden world — lush biosphere. Survey bounty +60 credits.');
    const target = world.systems[6];
    const result = scanSystem(world, target);
    if (result) logAdd(world.log, 'Pell: Derelict freighter — salvaged 25 fuel from its tanks.', 'good');
    world.ship.x = target.x - 60;
    world.ship.y = target.y - 45;
    world.ship.angle = 2.4;
    world.scanFlash = { x: target.x, y: target.y, t: 0.6 };
    world.fuel = 91;
    world.timeLeft = 318;
    world.credits = 220;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'win') {
    // All eight charted — the win overlay over a full log.
    for (let i = 0; i < world.systems.length; i++) {
      const s = world.systems[i];
      if (!s.charted) scanSystem(world, s);
    }
    logAdd(world.log, 'Vess: Home port — charts filed, tanks topped up.', 'good');
    logAdd(world.log, 'Ondar: Anomaly — a gravity eddy. Charted shortcut: next burn costs half fuel.', 'good');
    logAdd(world.log, 'Tessik: Derelict freighter — salvaged 25 fuel from its tanks.', 'good');
    logAdd(world.log, 'Kharun: Anomaly — a gravity eddy. Charted shortcut: next burn costs half fuel.', 'good');
    logAdd(world.log, 'Mirell: Garden world — lush biosphere. Survey bounty +60 credits.', 'good');
    logAdd(world.log, 'Solene: Garden world — lush biosphere. Survey bounty +60 credits.', 'good');
    logAdd(world.log, 'Pell: Derelict freighter — salvaged 25 fuel from its tanks.', 'good');
    logAdd(world.log, 'Draavik: Ancient relic — a silent beacon. The Cartographers pay +90 credits.', 'good');
    world.fuel = 38;
    world.timeLeft = 144;
    world.credits = 340;
    world.over = 'win';
    return { screen: SCREEN_WIN };
  }
  return { screen: SCREEN_PLAY };
}

export { SCREEN_LOSE };
