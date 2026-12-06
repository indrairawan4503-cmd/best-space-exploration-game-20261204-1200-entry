// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. Screens: title,
// play, paused, win, lose.
// ?seed=N fixes the star map. ?shot=cover|scan|discovery|win (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import {
  createWorld, startMission, worldUpdate, worldScan, worldSetCourse,
  scanHint, SCREEN_TITLE, SCREEN_PLAY, SCREEN_WIN, SCREEN_LOSE,
} from './world.js';
import {
  ACTION_CONFIRM, ACTION_PAUSE, ACTION_SCAN, ACTION_RESTART, createInput,
} from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function announce(text) {
  status.textContent = text;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, scanHint(world));
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, {
    onMapClick(x, y) {
      if (screen === SCREEN_PLAY) worldSetCourse(world, x, y);
    },
  });
  let screen = SCREEN_TITLE;
  let paused = false;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function reset() {
    const fresh = createWorld(createRandom(seed));
    Object.keys(world).forEach((k) => delete world[k]);
    Object.assign(world, fresh);
    screen = SCREEN_TITLE;
    paused = false;
  }

  function frame(now) {
    const pressed = input.takePressed();
    if (pressed.has(ACTION_RESTART)) {
      reset();
      announce('Mission restarted. Chart all 8 systems.');
    } else if (screen === SCREEN_TITLE && pressed.has(ACTION_CONFIRM)) {
      screen = SCREEN_PLAY;
      startMission(world);
      announce('Mission started. Chart all 8 systems before the clock runs out.');
    } else if ((screen === SCREEN_WIN || screen === SCREEN_LOSE) && pressed.has(ACTION_CONFIRM)) {
      reset();
    } else if (screen === SCREEN_PLAY && pressed.has(ACTION_PAUSE)) {
      paused = !paused;
      announce(paused ? 'Paused.' : 'Resumed.');
    } else if (screen === SCREEN_PLAY && pressed.has(ACTION_SCAN) && !paused) {
      worldScan(world);
    }

    const dt = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    if (screen === SCREEN_PLAY && !paused) {
      accumulator += dt;
      while (accumulator >= STEP) {
        worldUpdate(world, input.state, STEP);
        accumulator -= STEP;
        if (world.over) break;
      }
      if (world.over === 'win') {
        screen = SCREEN_WIN;
        const score = world.credits + Math.round(world.timeLeft);
        if (score > best) {
          best = score;
          saveBest(best);
        }
        announce(`Chart complete. ${world.credits} credits, ${Math.round(world.timeLeft)} seconds to spare.`);
      } else if (world.over === 'fuel' || world.over === 'time') {
        screen = SCREEN_LOSE;
        announce(world.over === 'fuel' ? 'Out of fuel — adrift.' : 'The mission clock ran out.');
      }
    }

    const hint = paused ? 'Paused — press P to resume' : scanHint(world);
    renderer.draw(world, paused ? SCREEN_PLAY : screen, hint);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
