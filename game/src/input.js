// Keyboard + mouse, one job: turn presses and clicks into the game's
// actions. Jump on Space / ArrowUp / W / click, slide on ArrowDown / S,
// dash on Shift / X, pause on P / Escape, mute on M. Confirm (start /
// restart) on Space / Enter / click. Held keys steer nothing else: the
// turkey runs on its own, the player only jumps, slides and dashes.
export const ACTION_JUMP = 1;
export const ACTION_SLIDE = 2;
export const ACTION_DASH = 4;
export const ACTION_CONFIRM = 8;
export const ACTION_PAUSE = 16;
export const ACTION_MUTE = 32;

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE_KEYS = new Set(['ArrowDown', 'KeyS']);
const DASH_KEYS = new Set(['ShiftLeft', 'ShiftRight', 'KeyX']);
const CONFIRM_KEYS = new Set(['Space', 'Enter', 'ArrowUp', 'KeyW']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const MUTE_KEYS = new Set(['KeyM']);

export function createInput(canvas) {
  let queued = 0;
  let slideHeld = false;
  let jumpHeld = false;

  function press(action) {
    queued |= action;
  }

  function onKeyDown(event) {
    if (event.repeat) {
      if (JUMP_KEYS.has(event.code)) jumpHeld = true;
      if (SLIDE_KEYS.has(event.code)) slideHeld = true;
      return;
    }
    if (JUMP_KEYS.has(event.code)) {
      jumpHeld = true;
      press(ACTION_JUMP);
    }
    if (SLIDE_KEYS.has(event.code)) {
      slideHeld = true;
      press(ACTION_SLIDE);
    }
    if (DASH_KEYS.has(event.code)) press(ACTION_DASH);
    if (CONFIRM_KEYS.has(event.code)) press(ACTION_CONFIRM);
    if (PAUSE_KEYS.has(event.code)) press(ACTION_PAUSE);
    if (MUTE_KEYS.has(event.code)) press(ACTION_MUTE);
    if (event.code === 'KeyR') press(ACTION_RESTART);
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(event.code)) event.preventDefault();
  }

  function onKeyUp(event) {
    if (JUMP_KEYS.has(event.code)) jumpHeld = false;
    if (SLIDE_KEYS.has(event.code)) slideHeld = false;
  }

  function onPointerDown(event) {
    // Clicking the canvas jumps; the title and end screens treat a click
    // as confirm, and the world only sees the jump when it is running.
    press(ACTION_JUMP | ACTION_CONFIRM);
    event.preventDefault();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    // Take and clear the actions queued since the last call.
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
    slideHeld() { return slideHeld; },
    jumpHeld() { return jumpHeld; },
  };
}

// The restart key: R restarts from the end screen without a click.
export const ACTION_RESTART = 64;
