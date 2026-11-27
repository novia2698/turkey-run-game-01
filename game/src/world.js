// The world: the turkey, the farmer, the hazards and the pickups, and the
// one fixed-step advance the loop and the screenshot autopilot share.
// The turkey runs right at a speed that grows with distance; the farmer
// trails behind on the left and closes in on every stumble. Three hits
// and he grabs the bird; 1500 m and the turkey reaches the forest gate.
import { ESCAPE_DISTANCE, FARMER, GROUND_Y, LIVES, PLAYER, SCORE, SPAWN, STAGES, TURKEY_X, VIEW, speedAt } from './config.js';
import { pick, range } from './random.js';

export const KIND_FENCE = 'fence';
export const KIND_HAY = 'hay';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_MUD = 'mud';
export const KIND_CORN = 'corn';
export const KIND_PIE = 'pie';
export const KIND_FEATHER = 'feather';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_OVER = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_DASH = 16;
export const EVENT_JUMP = 32;

const GROUND_HAZARDS = [KIND_FENCE, KIND_HAY, KIND_OVEN, KIND_PUMPKIN, KIND_MUD];
const AIR_HAZARDS = [KIND_KNIFE];

// What each hazard looks like on the ground, in pixels.
const SHAPES = {
  [KIND_FENCE]: { w: 46, h: 62 },
  [KIND_HAY]: { w: 58, h: 52 },
  [KIND_OVEN]: { w: 78, h: 108 },
  [KIND_KNIFE]: { w: 64, h: 18 },
  [KIND_PUMPKIN]: { w: 44, h: 40 },
  [KIND_MUD]: { w: 96, h: 14 },
  [KIND_CORN]: { w: 30, h: 34 },
  [KIND_PIE]: { w: 34, h: 26 },
  [KIND_FEATHER]: { w: 26, h: 34 },
};

function stageFor(distance) {
  let stage = STAGES[0];
  for (const candidate of STAGES) if (distance >= candidate.from) stage = candidate;
  return stage;
}

function hazardKindsFor(distance) {
  // The kitchen brings ovens and more knives; the farmyard is fences,
  // hay and pumpkins. Knives fly at head height, so they need a slide.
  if (distance >= 1000) return [KIND_OVEN, KIND_KNIFE, KIND_KNIFE, KIND_FENCE, KIND_HAY, KIND_MUD];
  if (distance >= 500) return [KIND_FENCE, KIND_HAY, KIND_KNIFE, KIND_PUMPKIN, KIND_MUD];
  return [KIND_FENCE, KIND_HAY, KIND_PUMPKIN, KIND_MUD];
}

export function createWorld(random) {
  const state = freshState();

  function freshState() {
    return {
      time: 0,
      distance: 0,
      score: 0,
      scoreFloat: 0,
      lives: LIVES,
      farmerGap: FARMER.startGap,
      speed: 0,
      stage: STAGES[0],
      player: {
        x: TURKEY_X, y: GROUND_Y - PLAYER.height,
        width: PLAYER.width, height: PLAYER.height,
        vy: 0, grounded: true, jumps: 0,
        sliding: false, slideLeft: 0,
        dashing: false, dashLeft: 0, dashCooldown: 0,
        mudSlow: 0,
      },
      items: [],
      spawnIn: SPAWN.firstAt,
      particles: [],
      flashes: [],
      over: false,
      escaped: false,
      cause: '',
      best: 0,
    };
  }

  function reset() {
    const kept = state.best;
    Object.assign(state, freshState());
    state.best = kept;
  }

  function spawnHazard() {
    const kinds = hazardKindsFor(state.distance);
    const kind = pick(random, kinds);
    const shape = SHAPES[kind];
    const y = kind === KIND_KNIFE
      ? GROUND_Y - 96 - range(random, 0, 26) // head height: slide under it
      : GROUND_Y - shape.h;
    state.items.push({
      kind, x: VIEW.width + 40, y,
      width: shape.w, height: shape.h,
      active: true, passed: false, spin: range(random, 0, Math.PI * 2),
    });
    // A treat often rides just past a hazard: risk against reward.
    if (random() < 0.55) {
      const treat = pick(random, [KIND_CORN, KIND_CORN, KIND_PIE, KIND_FEATHER]);
      const shape2 = SHAPES[treat];
      const air = treat === KIND_FEATHER;
      state.items.push({
        kind: treat, x: VIEW.width + 40 + range(random, 90, 190),
        y: air ? GROUND_Y - 150 : GROUND_Y - shape2.h - 6,
        width: shape2.w, height: shape2.h,
        active: true, passed: false, spin: 0,
      });
    }
  }

  function burst(x, y, colour, count) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x, y, vx: range(random, -160, 160), vy: range(random, -260, -40),
        life: range(random, 0.3, 0.7), maxLife: 0.7, colour,
        size: range(random, 3, 7),
      });
    }
  }

  function hitPlayer(item) {
    item.active = false;
    state.lives -= 1;
    state.farmerGap = Math.max(0, state.farmerGap - FARMER.hitClose);
    state.player.mudSlow = 0;
    burst(state.player.x + 30, state.player.y + 20, '#ff5a4e', 16);
    state.flashes.push({ life: 0.35, maxLife: 0.35 });
    if (state.lives <= 0 || state.farmerGap <= 0) {
      state.over = true;
      state.cause = 'caught';
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function collect(item) {
    item.active = false;
    let gained = 0;
    if (item.kind === KIND_CORN) gained = SCORE.corn;
    else if (item.kind === KIND_PIE) gained = SCORE.pie;
    else if (item.kind === KIND_FEATHER) gained = SCORE.feather;
    state.score += gained;
    state.farmerGap = Math.min(FARMER.startGap, state.farmerGap + 6);
    burst(item.x + 15, item.y + 15, item.kind === KIND_FEATHER ? '#ffd94a' : '#ffb347', 8);
    return EVENT_PICKUP;
  }

  function overlaps(a, b) {
    // Forgiving by a few pixels: a graze is not a hit.
    return a.x + 6 < b.x + b.width - 4 && a.x + a.width - 6 > b.x + 4
      && a.y + 6 < b.y + b.height - 4 && a.y + a.height - 6 > b.y + 4;
  }

  // Advance the world one fixed step. `controls` is edge-triggered by the
  // loop: { jump, slide, dash, slideHeld }. `attract` runs the title-screen
  // demo: the turkey runs and nothing can hurt it.
  function step(dt, controls, attract) {
    if (state.over || state.escaped) return EVENT_NONE;
    const player = state.player;
    state.time += dt;
    let events = EVENT_NONE;

    // Speed: base grows with distance; mud halves it briefly; dash bursts.
    let speed = speedAt(state.distance);
    if (player.mudSlow > 0) {
      speed *= 0.45;
      player.mudSlow -= dt;
    }
    if (player.dashing) {
      speed += PLAYER.dashSpeed;
      player.dashLeft -= dt;
      if (player.dashLeft <= 0) player.dashing = false;
    }
    if (player.dashCooldown > 0) player.dashCooldown -= dt;
    state.speed = speed;
    state.distance += (speed * dt) / 12; // 12 px ≈ 1 m at full tilt
    // Distance trickles into the score through a float accumulator, so
    // the sub-point gain of one step is kept instead of floored away.
    state.scoreFloat += (speed * dt * SCORE.perMetre) / 12;
    const whole = Math.floor(state.scoreFloat);
    state.score += whole;
    state.scoreFloat -= whole;
    state.stage = stageFor(state.distance);
    if (state.distance >= ESCAPE_DISTANCE) {
      state.escaped = true;
      state.cause = 'escaped';
      return EVENT_ESCAPED;
    }

    // Jump: grounded jump, then one double jump in the air.
    if (controls.jump) {
      if (player.grounded) {
        player.vy = -PLAYER.jumpSpeed;
        player.grounded = false;
        player.jumps = 1;
        events |= EVENT_JUMP;
      } else if (player.jumps < 2) {
        player.vy = -PLAYER.doubleJumpSpeed;
        player.jumps = 2;
        events |= EVENT_JUMP;
      }
    }
    // Slide: hold to stay low under the knives.
    if (controls.slide && player.grounded) {
      player.sliding = true;
      player.slideLeft = PLAYER.slideTime;
      player.height = PLAYER.slideHeight;
      player.y = GROUND_Y - player.height;
    }
    if (player.sliding) {
      player.slideLeft -= dt;
      if (player.slideLeft <= 0 || !controls.slideHeld) {
        player.sliding = false;
        player.height = PLAYER.height;
        player.y = GROUND_Y - player.height;
      }
    }
    // Dash: a burst with a cooldown; it also shakes a knife off the air.
    if (controls.dash && player.dashCooldown <= 0 && !player.dashing) {
      player.dashing = true;
      player.dashLeft = PLAYER.dashTime;
      player.dashCooldown = PLAYER.dashCooldown;
      state.score += SCORE.dashBonus;
    }

    // Gravity and landing.
    player.vy += PLAYER.gravity * dt;
    player.y += player.vy * dt;
    if (player.y >= GROUND_Y - player.height) {
      player.y = GROUND_Y - player.height;
      player.vy = 0;
      player.grounded = true;
      player.jumps = 0;
    }

    // Spawning.
    state.spawnIn -= dt;
    if (state.spawnIn <= 0) {
      spawnHazard();
      state.spawnIn = range(random, SPAWN.minGap, SPAWN.maxGap)
        * (state.distance > 800 ? 0.85 : 1);
    }

    // Move the world left past the turkey; knives spin as they fly.
    for (const item of state.items) {
      if (!item.active) continue;
      item.x -= speed * dt * (item.kind === KIND_KNIFE ? 1.35 : 1);
      if (item.kind === KIND_KNIFE) item.spin += dt * 9;
      if (item.x + item.width < 0) item.active = false;
    }
    state.items = state.items.filter((item) => item.active);

    // Collisions.
    if (!attract) {
      for (const item of state.items) {
        if (!item.active) continue;
        const box = {
          x: player.x, y: player.y, width: player.width, height: player.height,
        };
        if (item.kind === KIND_MUD) {
          if (overlaps(box, item) && player.grounded) {
            item.active = false;
            player.mudSlow = 0.9;
            state.farmerGap = Math.max(0, state.farmerGap - FARMER.mudClose);
            burst(item.x, GROUND_Y - 6, '#7a5230', 10);
            if (state.farmerGap <= 0) {
              state.over = true;
              state.cause = 'caught';
              return EVENT_HIT | EVENT_OVER;
            }
          }
          continue;
        }
        if (item.kind === KIND_CORN || item.kind === KIND_PIE || item.kind === KIND_FEATHER) {
          if (overlaps(box, item)) events |= collect(item);
          continue;
        }
        if (overlaps(box, item)) {
          events |= hitPlayer(item);
          if (events & EVENT_OVER) return events;
        }
      }
    }

    // The farmer recovers a little ground when the turkey runs clean.
    state.farmerGap = Math.min(FARMER.startGap, state.farmerGap + FARMER.recoverPerSecond * dt);

    // Particles and hit flashes age out.
    for (const p of state.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 900 * dt;
      p.life -= dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
    for (const f of state.flashes) f.life -= dt;
    state.flashes = state.flashes.filter((f) => f.life > 0);
    return events;
  }

  return { state, reset, step };
}
