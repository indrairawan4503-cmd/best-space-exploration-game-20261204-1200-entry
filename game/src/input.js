// Input: keyboard thrust + mouse course-setting. One object the loop reads;
// the main loop owns what each action means.
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_SCAN = 'scan';
export const ACTION_RESTART = 'restart';

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Enter: ACTION_CONFIRM, Space: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE, Escape: ACTION_PAUSE,
  KeyE: ACTION_SCAN,
  KeyR: ACTION_RESTART,
};

export function createInput(canvas, handlers) {
  const state = { up: false, down: false, left: false, right: false };
  const pressed = new Set();

  function onKeyDown(e) {
    const action = KEYMAP[e.code];
    if (!action) return;
    e.preventDefault();
    if (action === ACTION_CONFIRM || action === ACTION_PAUSE || action === ACTION_SCAN || action === ACTION_RESTART) {
      if (!e.repeat) pressed.add(action);
    } else {
      state[action] = true;
    }
  }
  function onKeyUp(e) {
    const action = KEYMAP[e.code];
    if (action && action in state) state[action] = false;
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 1280;
    const y = ((e.clientY - rect.top) / rect.height) * 720;
    // The SCAN button in the right panel.
    if (x >= 900 && x <= 1260 && y >= 68 && y <= 112) {
      pressed.add(ACTION_SCAN);
      return;
    }
    handlers.onMapClick(x, y);
  });

  return {
    state,
    takePressed() {
      const out = new Set(pressed);
      pressed.clear();
      return out;
    },
  };
}
