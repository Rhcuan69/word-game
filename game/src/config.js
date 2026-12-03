// Every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 648 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** Seven lanes letters fall down. */
export const LANES = 7;
export const LANE_WIDTH = 150;
export const LANE_X0 = 115;

export const TILE = { size: 58, gap: 6 };

export const LIVES = 3;

/** Letters that may sit piled on the ground before a life is lost. */
export const GROUND_MAX = 10;

/** A word must be at least this long to score. */
export const MIN_WORD = 3;
/** The tray holds at most this many picked letters. */
export const TRAY_MAX = 8;

/** Letter point values, Scrabble-style. */
export const LETTER_VALUE = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};

/** How often each letter is dealt, by rough English frequency. */
export const LETTER_WEIGHT = {
  A: 82, B: 15, C: 28, D: 43, E: 127, F: 22, G: 20, H: 61, I: 70, J: 2,
  K: 8, L: 40, M: 24, N: 68, O: 75, P: 19, Q: 1, R: 60, S: 63, T: 91,
  U: 28, V: 10, W: 24, X: 2, Y: 20, Z: 1,
};

/** Spawn: seconds between new letters at level 1, and how it tightens. */
export const SPAWN = { interval: 0.8, perLevel: 0.92, min: 0.38 };
/** Fall speed in px/s at level 1, and its growth per level. */
export const FALL = { speed: 52, perLevel: 1.14, max: 210 };
/** Most falling tiles allowed at once, so the field never overcrowds. */
export const MAX_FALLING = 26;
/** Words to clear before the level rises. */
export const LEVEL_WORDS = 6;
/** Chance a spawned tile is a wildcard star, per level (0.03 + 0.004/level). */
export const WILD = { base: 0.03, perLevel: 0.004, max: 0.07 };

/** Length multiplier on a word's letter points. */
export function lengthBonus(len) {
  if (len <= 3) return 1;
  if (len === 4) return 1.5;
  if (len === 5) return 2;
  if (len === 6) return 2.5;
  if (len === 7) return 3;
  return 4;
}

/** Combo multiplier: 1 + 0.25 per chain step, capped at x3. */
export function comboBonus(combo) {
  return Math.min(3, 1 + 0.25 * Math.max(0, combo - 1));
}

/** Points a hint costs. */
export const HINT_COST = 25;
/** Points a rush target is worth on top of its word score. */
export const RUSH_BONUS = 150;
/** Seconds a rush target stays up. */
export const RUSH_SECONDS = 25;
/** A rush target appears after this many words. */
export const RUSH_EVERY = 5;

export const PALETTE = {
  backdrop: '#141824',
  sky: '#1c2233',
  ground: '#262d42',
  laneLine: '#232a3d',
  tile: '#f5f0e1',
  tileEdge: '#d8cfae',
  tileText: '#23283a',
  wild: '#ffd94d',
  wildText: '#5a3d00',
  picked: '#7dd8a6',
  tray: '#20273a',
  trayEdge: '#3a4560',
  accent: '#ffb454',
  good: '#7dd8a6',
  bad: '#ff6b6b',
  text: '#f2f4f8',
  muted: '#9aa3b5',
  panel: '#1e2436',
  gold: '#ffd94d',
  rush: '#ff9d5c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'letterfall.best';
