// Ship physics: thrust, drift, drag. The ship has inertia — you burn, you
// coast, you overshoot. That is the whole feel of the game.
import { THRUST, MAX_SPEED, DRAG, FUEL_BURN, COURSE_SPEED } from './config.js';

export function createShip(x, y) {
  return {
    x, y, vx: 0, vy: 0, angle: -Math.PI / 2,
    thrusting: false, course: null, // {x, y} autopilot target or null
  };
}

export function shipThrust(ship, dirX, dirY, dt, fuel) {
  // Returns fuel spent. No fuel, no burn.
  if (fuel <= 0 || (dirX === 0 && dirY === 0)) {
    ship.thrusting = false;
    return 0;
  }
  const len = Math.hypot(dirX, dirY) || 1;
  const ax = (dirX / len) * THRUST;
  const ay = (dirY / len) * THRUST;
  ship.vx += ax * dt;
  ship.vy += ay * dt;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) {
    ship.vx = (ship.vx / speed) * MAX_SPEED;
    ship.vy = (ship.vy / speed) * MAX_SPEED;
  }
  ship.angle = Math.atan2(dirY, dirX);
  ship.thrusting = true;
  ship.course = null; // manual burn cancels autopilot
  return FUEL_BURN * dt;
}

export function shipStep(ship, dt) {
  if (ship.course) {
    // Autopilot: steer toward the course target, ease off on arrival.
    const dx = ship.course.x - ship.x;
    const dy = ship.course.y - ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 14) {
      ship.course = null;
      ship.vx *= 0.5;
      ship.vy *= 0.5;
    } else {
      const want = Math.min(COURSE_SPEED, dist * 1.6);
      ship.vx += ((dx / dist) * want - ship.vx) * Math.min(1, dt * 2.2);
      ship.vy += ((dy / dist) * want - ship.vy) * Math.min(1, dt * 2.2);
      ship.angle = Math.atan2(dy, dx);
      ship.thrusting = true;
    }
  } else if (!ship.thrusting) {
    // Coasting: drag bleeds speed, never quite to zero.
    const keep = Math.pow(DRAG, dt);
    ship.vx *= keep;
    ship.vy *= keep;
    if (Math.hypot(ship.vx, ship.vy) < 1) {
      ship.vx = 0;
      ship.vy = 0;
    }
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The chart has edges; bounce softly off them.
  if (ship.x < 20) { ship.x = 20; ship.vx = Math.abs(ship.vx) * 0.4; }
  if (ship.x > 860) { ship.x = 860; ship.vx = -Math.abs(ship.vx) * 0.4; }
  if (ship.y < 20) { ship.y = 20; ship.vy = Math.abs(ship.vy) * 0.4; }
  if (ship.y > 700) { ship.y = 700; ship.vy = -Math.abs(ship.vy) * 0.4; }
  ship.thrusting = false;
}
