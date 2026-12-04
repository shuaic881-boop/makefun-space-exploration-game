// A small seeded generator (a 32-bit linear congruential generator with a
// xor-shift finish): the same seed gives the same stars, asteroids and sample
// spots, which is what makes the screenshot scenes repeatable.

export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    let value = state ^ (state >>> 15);
    value = Math.imul(value, 2246822519) >>> 0;
    value ^= value >>> 13;
    return (value >>> 0) / 4294967296;
  };
}

// Pick an integer in [min, max) from a random function.
export function randomInt(random, min, max) {
  return min + Math.floor(random() * (max - min));
}
