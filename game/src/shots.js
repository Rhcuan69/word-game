// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world, steered by a simple autopilot that looks
// at the letters on screen, finds a word in the dictionary and spells it, so
// the frame is what a short game really looks like and the same seed always
// gives the same frame.

import { STEP } from './config.js';
import { LETTER_VALUE } from './config.js';
import { findWord } from './words.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 42;
const END_LIMIT_SECONDS = 600;

/** One autopilot move: find a word in the letters on screen and spell it. */
function autopilotMove(world) {
  const letters = world.visibleLetters();
  const word = findWord(letters, (ch) => LETTER_VALUE[ch] ?? 1);
  if (word === null) return false;
  for (const ch of word) {
    if (!world.pickLetter(ch)) {
      world.clearTray();
      return false;
    }
  }
  world.submitWord();
  return true;
}

/** Pick a findable word into the tray and leave it unsubmitted. */
function stageTrayWord(world) {
  const word = findWord(world.visibleLetters(), (ch) => LETTER_VALUE[ch] ?? 1);
  if (word === null) return;
  for (const ch of word) {
    if (!world.pickLetter(ch)) {
      world.clearTray();
      return;
    }
  }
}

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  world.start();
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  // The play scene's pilot moves slower than the end scene's, so the field
  // stays lively with letters on screen instead of being eaten bare.
  const moveEvery = name === 'play' ? 1.6 : 0.55;
  let moveTimer = 2;
  for (let i = 0; i < limit / STEP; i += 1) {
    moveTimer -= STEP;
    if (moveTimer <= 0) {
      moveTimer = moveEvery;
      autopilotMove(world);
    }
    const events = world.step(STEP);
    if (world.screen === SCREEN_OVER) break;
    if (name === 'play' && world.wordsFound >= 2) break;
    void events;
  }
  // The play scene ends mid-word: let letters pile up for a while with no
  // moves, then pick a findable word into the tray and leave it unsubmitted,
  // so the frame shows a lively field, the tray and the last score pop.
  if (name === 'play' && world.screen === SCREEN_PLAY) {
    for (let i = 0; i < 12 / STEP; i += 1) world.step(STEP);
    stageTrayWord(world);
  }
  const over = world.screen === SCREEN_OVER;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.score };
}
