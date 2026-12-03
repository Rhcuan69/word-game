// LETTERFALL's entry point: wires the world, the renderer, input and sound
// together and runs the fixed-step loop. A `?shot=start|play|end&seed=N`
// query stages a screenshot scene instead of a live game, and
// `window.__letterfall` exposes the world for staging and debugging.

import { FIELD, STEP, BEST_KEY } from './config.js';
import { World, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, EVENT_OVER, EVENT_WORD, EVENT_BAD, EVENT_LIFE, EVENT_LEVEL, EVENT_RUSH, EVENT_HINT } from './world.js';
import { Renderer } from './render.js';
import { attachInput, tileAt } from './input.js';
import { Sfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? '1') || 1;

const world = new World(seed);
const renderer = new Renderer(canvas);
const sfx = new Sfx();
let best = 0;
try {
  best = Number(localStorage.getItem(BEST_KEY) ?? '0') || 0;
} catch {
  best = 0;
}

function announce(text) {
  status.textContent = text;
}

function playEvents(events) {
  if (events & EVENT_WORD) sfx.word();
  if (events & EVENT_BAD) sfx.bad();
  if (events & EVENT_LIFE) sfx.life();
  if (events & EVENT_LEVEL) sfx.level();
  if (events & EVENT_RUSH) sfx.rush();
  if (events & EVENT_HINT) sfx.pick();
  if (events & EVENT_OVER) {
    sfx.over();
    if (world.score > best) {
      best = world.score;
      try {
        localStorage.setItem(BEST_KEY, String(best));
      } catch {
        // Private mode: the best score simply does not persist.
      }
    }
    announce(`Game over. Score ${world.score}. Best word ${world.bestWord.toUpperCase() || 'none'}.`);
  }
}

const hooks = {
  type(letter) {
    if (world.screen === SCREEN_TITLE) {
      startGame();
      return;
    }
    if (world.screen === SCREEN_PLAY && world.pickLetter(letter)) {
      sfx.pick();
      announce(`${world.trayWord().toUpperCase()} — press Enter to submit`);
    }
  },
  confirm() {
    if (world.screen === SCREEN_TITLE || world.screen === SCREEN_OVER) {
      startGame();
      return;
    }
    if (world.screen === SCREEN_PLAY) playEvents(world.submitWord());
  },
  backspace() {
    if (world.screen === SCREEN_PLAY) world.backspace();
  },
  hint() {
    if (world.screen === SCREEN_PLAY) playEvents(world.useHint());
  },
  pause() {
    if (world.screen === SCREEN_PLAY) {
      world.paused = !world.paused;
      announce(world.paused ? 'Paused.' : 'Resumed.');
    }
  },
  mute() {
    sfx.muted = !sfx.muted;
    announce(sfx.muted ? 'Sound off.' : 'Sound on.');
  },
  click(x, y) {
    if (world.screen === SCREEN_TITLE || world.screen === SCREEN_OVER) {
      startGame();
      return;
    }
    if (world.screen !== SCREEN_PLAY) return;
    const tile = tileAt(world.tiles, x, y);
    if (tile !== null) {
      const letter = tile.letter === '*' ? promptLetter() : tile.letter;
      if (letter !== null && world.pickLetter(letter)) sfx.pick();
    }
  },
};

/** A wildcard tile needs a letter to stand for: ask with a tiny prompt. */
function promptLetter() {
  const answer = window.prompt('This ★ star can be any letter. Which one? (A–Z)');
  if (answer === null) return null;
  const ch = answer.trim().toUpperCase();
  return /^[A-Z]$/.test(ch) ? ch : null;
}

function startGame() {
  world.start();
  announce('Letters are falling. Type letters to spell words, Enter submits.');
}

attachInput(canvas, hooks);

// Staging handle: the screenshot scenes and any debug tooling read the world
// through this, never through a second copy of the state.
window.__letterfall = { world, FIELD, stageShot };

if (shot !== null) {
  const staged = stageShot(shot, world);
  world.screen = staged.screen === 'over' ? SCREEN_OVER : staged.screen === 'play' ? SCREEN_PLAY : SCREEN_TITLE;
  best = staged.best;
  renderer.draw(world, best);
} else {
  let last = performance.now();
  let acc = 0;
  announce('LETTERFALL. Press Enter to play.');
  const frame = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      acc -= STEP;
      playEvents(world.step(STEP));
    }
    renderer.draw(world, best);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
