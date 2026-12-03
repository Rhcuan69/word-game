// A small seeded generator (mulberry32) so a screenshot seed always replays
// the same letters, and a couple of helpers built on it.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [0, n). */
export function int(rng, n) {
  return Math.floor(rng() * n);
}

/** Pick one entry from a weighted table {key: weight}. */
export function weighted(rng, table) {
  let total = 0;
  for (const key of Object.keys(table)) total += table[key];
  let roll = rng() * total;
  for (const key of Object.keys(table)) {
    roll -= table[key];
    if (roll <= 0) return key;
  }
  return Object.keys(table)[0];
}
