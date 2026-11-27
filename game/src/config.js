// Gobble Dash — tuning constants for the turkey escape run.
// One file, one job: every number the world, the renderer and the
// screenshot autopilot share lives here, so a balance tweak is one edit.
export const VIEW = { width: 960, height: 540 };
export const GROUND_Y = 470;
export const TURKEY_X = 180;
export const STEP = 1 / 60;
export const BEST_KEY = 'gobble-dash-best';

// The run ends at the forest gate: 1500 m of farmyard, barn and kitchen.
export const ESCAPE_DISTANCE = 1500;
export const STAGES = [
  { name: 'THE FARMYARD', from: 0, sky: '#ffd9a0', far: '#e8a85c', near: '#c97e2e', ground: '#8a5a2b', grass: '#7fae4e' },
  { name: 'THE BARN', from: 500, sky: '#f7b267', far: '#b06a2e', near: '#7e4a22', ground: '#6e4423', grass: '#a8873c' },
  { name: 'THE KITCHEN', from: 1000, sky: '#e88f7a', far: '#8f4a3a', near: '#5f3226', ground: '#4a2c20', grass: '#c96f4a' },
];

export const PLAYER = {
  width: 64,
  height: 58,
  slideHeight: 34,
  jumpSpeed: 780,
  doubleJumpSpeed: 700,
  gravity: 2300,
  slideTime: 0.55,
  dashTime: 0.35,
  dashCooldown: 3.0,
  dashSpeed: 420,
};

export const LIVES = 3;
export const BASE_SPEED = 300;
export const MAX_SPEED = 560;
// Speed grows with distance: the farmer never lets up.
export function speedAt(distance) {
  return Math.min(MAX_SPEED, BASE_SPEED + distance * 0.14);
}

export const SPAWN = {
  // Seconds between hazard spawns; tightens as the run goes on.
  minGap: 0.62,
  maxGap: 1.25,
  firstAt: 1.1,
};

export const SCORE = {
  corn: 10,
  pie: 25,
  feather: 50,
  perMetre: 1,
  dashBonus: 2,
};

export const FARMER = {
  // The farmer starts this far behind the turkey (px on screen) and
  // closes in on every stumble; at 0 he grabs the bird.
  startGap: 150,
  hitClose: 55,
  mudClose: 22,
  recoverPerSecond: 6,
};