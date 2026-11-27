// A tiny seeded RNG (mulberry32): the same seed always deals the same
// farm, so a screenshot staged with ?seed=N is the same frame every time.
export function createRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick one of `choices` with the seeded stream, and a value in [min, max).
export function pick(random, choices) {
  return choices[Math.floor(random() * choices.length)];
}
export function range(random, min, max) {
  return min + random() * (max - min);
}
