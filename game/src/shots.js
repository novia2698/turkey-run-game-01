// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays
// the real rules forward from a fresh world, steered by a small autopilot
// (jump the fences and ovens, slide under the knives, chase the corn), so
// every frame is what a short game really looks like and the same seed
// always gives the same frame. The end scene steers badly on purpose, so
// the farmer catches the turkey like a hurried player would be caught.
import { ESCAPE_DISTANCE, GROUND_Y, STEP, VIEW } from './config.js';
import { EVENT_OVER, KIND_KNIFE, KIND_MUD, KIND_OVEN } from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const KITCHEN_TARGET = 1080;
const LIMIT_SECONDS = 150;
const SAMPLE = STEP;

// The nearest hazard ahead of the turkey, if any.
function nextHazard(state) {
  let best = null;
  for (const item of state.items) {
    if (!item.active) continue;
    if (item.kind === 'corn' || item.kind === 'pie' || item.kind === 'feather') continue;
    if (item.x + item.width < state.player.x) continue;
    if (best === null || item.x < best.x) best = item;
  }
  return best;
}

// The nearest treat worth jumping for (a feather floats high).
function nextFeather(state) {
  for (const item of state.items) {
    if (!item.active || item.kind !== 'feather') continue;
    if (item.x > state.player.x && item.x - state.player.x < 260) return item;
  }
  return null;
}

function autopilot(state) {
  const player = state.player;
  const controls = { jump: false, slide: false, dash: false, slideHeld: false };
  const hazard = nextHazard(state);
  if (hazard) {
    const gap = hazard.x - (player.x + player.width);
    if (hazard.kind === KIND_KNIFE) {
      // Slide under it while it is overhead.
      if (gap < 240 && hazard.x + hazard.width > player.x - 20) {
        controls.slide = true;
        controls.slideHeld = true;
      }
    } else if (hazard.kind === KIND_MUD) {
      if (gap < 150 && player.grounded) controls.jump = true;
    } else if (gap < 200 && player.grounded) {
      controls.jump = true;
    } else if (hazard.kind === KIND_OVEN && gap < 130 && !player.grounded && player.jumps < 2) {
      // A tall oven needs the double jump to clear it.
      controls.jump = true;
    }
  }
  if (!controls.jump && nextFeather(state) && player.grounded) controls.jump = true;
  return controls;
}

// A careless pilot: never jumps, never slides. The farmer catches it fast.
function blindPilot() {
  return { jump: false, slide: false, dash: false, slideHeld: false };
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best distance to show. Names: start, play, kitchen, end; anything
 * else is start.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'kitchen' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      world.step(STEP, blindPilot(), true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'end') {
    for (let i = 0; i < LIMIT_SECONDS / STEP; i += 1) {
      if (world.step(STEP, blindPilot(), false) & EVENT_OVER) break;
    }
    const over = world.state.over;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.state.distance) };
  }
  const target = name === 'kitchen' ? KITCHEN_TARGET : null;
  const limit = name === 'kitchen' ? LIMIT_SECONDS : PLAY_SECONDS;
  for (let i = 0; i < limit / STEP; i += 1) {
    if (world.step(STEP, autopilot(world.state), false) & EVENT_OVER) break;
    if (target !== null && world.state.distance >= target) break;
  }
  const over = world.state.over;
  const escaped = world.state.escaped;
  return {
    screen: escaped ? SCREEN_ESCAPED : over ? SCREEN_OVER : SCREEN_PLAY,
    best: Math.floor(world.state.distance),
  };
}
