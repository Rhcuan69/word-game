// LETTERFALL's rules, kept apart from drawing and input. A world is a fresh
// game: letters fall down seven lanes, the player picks letters off the
// screen into a tray and submits words. A valid word pops its tiles for
// points and grows the combo; a letter that reaches the ground piles up,
// and a full ground pile costs a life. Three lives, then game over.

import {
  FIELD, LANES, LANE_X0, LANE_WIDTH, TILE, LIVES, GROUND_MAX, MIN_WORD,
  TRAY_MAX, LETTER_VALUE, LETTER_WEIGHT, SPAWN, FALL, MAX_FALLING,
  LEVEL_WORDS, WILD, HINT_COST, RUSH_BONUS, RUSH_SECONDS, RUSH_EVERY,
  lengthBonus, comboBonus,
} from './config.js';
import { makeRng, int, weighted } from './random.js';
import { isWord, findWord, WORDS } from './words.js';

export const EVENT_OVER = 1;
export const EVENT_WORD = 2;
export const EVENT_BAD = 4;
export const EVENT_LIFE = 8;
export const EVENT_LEVEL = 16;
export const EVENT_RUSH = 32;
export const EVENT_HINT = 64;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

let nextTileId = 1;

function laneX(lane) {
  return LANE_X0 + lane * LANE_WIDTH + (LANE_WIDTH - TILE.size) / 2;
}

/** A falling letter tile. `letter` is '*' for a wildcard star tile. */
function makeTile(lane, letter, speed) {
  return {
    id: nextTileId,
    lane,
    x: laneX(lane),
    y: -TILE.size - 4,
    letter,
    value: letter === '*' ? 0 : LETTER_VALUE[letter],
    speed,
    state: 'falling',
    popT: 0,
    asLetter: null,
  };
}

export class World {
  constructor(seed = 1) {
    this.seed = seed;
    this.reset();
  }

  reset() {
    this.rng = makeRng(this.seed);
    this.screen = SCREEN_TITLE;
    this.paused = false;
    this.tiles = [];
    this.tray = [];
    this.ground = [];
    this.score = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.wordsFound = 0;
    this.wordsThisLevel = 0;
    this.bestWord = '';
    this.bestWordPoints = 0;
    this.lives = LIVES;
    this.level = 1;
    this.elapsed = 0;
    this.spawnTimer = 0.6;
    this.rush = null;
    this.rushWords = 0;
    this.dealQueue = [];
    this.targetWord = null;
    this.message = '';
    this.messageT = 0;
    this.shakeT = 0;
    this.flashT = 0;
    this.particles = [];
    this.hint = null;
    this.hintT = 0;
    this.over = false;
  }

  start() {
    this.reset();
    this.screen = SCREEN_PLAY;
  }

  fallSpeed() {
    return Math.min(FALL.max, FALL.speed * Math.pow(FALL.perLevel, this.level - 1));
  }

  spawnInterval() {
    return Math.max(SPAWN.min, SPAWN.interval * Math.pow(SPAWN.perLevel, this.level - 1));
  }

  wildChance() {
    return Math.min(WILD.max, WILD.base + WILD.perLevel * (this.level - 1));
  }

  /**
   * The deal queue guarantees a word is always findable: it holds the
   * letters of a target word (shuffled, plus two random letters), dealt one
   * per spawn. When it runs out, a fresh target word is chosen. A player
   * may still spell any word from the letters on screen — the target only
   * guarantees the rain is never just noise.
   */
  ensureTarget() {
    const pool = WORDS.filter((w) => w.length >= 3 && w.length <= 6);
    this.targetWord = pool[int(this.rng, pool.length)];
    const letters = [...this.targetWord.toUpperCase()];
    letters.push(this.dealRandom(), this.dealRandom());
    for (let i = letters.length - 1; i > 0; i -= 1) {
      const j = int(this.rng, i + 1);
      [letters[i], letters[j]] = [letters[j], letters[i]];
    }
    this.dealQueue.push(...letters);
  }

  dealRandom() {
    return weighted(this.rng, LETTER_WEIGHT);
  }

  dealLetter() {
    if (this.rng() < this.wildChance()) return '*';
    if (this.dealQueue.length === 0) this.ensureTarget();
    return this.dealQueue.shift();
  }

  spawnTile() {
    const falling = this.tiles.filter((t) => t.state === 'falling').length;
    if (falling >= MAX_FALLING) return;
    // Pick a lane whose top is clear so tiles never spawn on top of each other.
    const lanes = [...Array(LANES).keys()];
    for (let i = lanes.length - 1; i > 0; i -= 1) {
      const j = int(this.rng, i + 1);
      [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
    }
    for (const lane of lanes) {
      // Tiles in a lane all fall at the same speed, so they never close on
      // each other: a lane is clear when its highest tile is already below
      // the new tile's landing spot (y -4), not a whole tile-height down.
      const top = this.tiles
        .filter((t) => t.lane === lane && t.state === 'falling')
        .reduce((min, t) => Math.min(min, t.y), Infinity);
      if (top > -4) {
        this.tiles.push(makeTile(lane, this.dealLetter(), this.fallSpeed()));
        return;
      }
    }
  }

  /** The letters currently on screen, lowest tile of each letter first. */
  visibleLetters() {
    return this.tiles
      .filter((t) => t.state === 'falling')
      .sort((a, b) => b.y - a.y)
      .map((t) => t.letter);
  }

  /**
   * Pick one tile for the typed letter: the lowest falling tile showing it,
   * or a wildcard star when no such tile is on screen. Returns false when
   * nothing can be picked.
   */
  pickLetter(ch) {
    if (this.screen !== SCREEN_PLAY || this.paused) return false;
    if (this.tray.length >= TRAY_MAX) return false;
    const letter = ch.toUpperCase();
    const falling = this.tiles.filter((t) => t.state === 'falling');
    let tile = null;
    let bestY = -Infinity;
    for (const t of falling) {
      if (t.letter === letter && t.y > bestY) {
        bestY = t.y;
        tile = t;
      }
    }
    if (tile === null) {
      for (const t of falling) {
        if (t.letter === '*' && t.y > bestY) {
          bestY = t.y;
          tile = t;
        }
      }
      if (tile === null) return false;
      tile.asLetter = letter;
    } else {
      tile.asLetter = letter;
    }
    tile.state = 'picked';
    this.tray.push(tile);
    this.burst(tile.x + TILE.size / 2, tile.y + TILE.size / 2, '#7dd8a6', 5);
    return true;
  }

  /** Return the last picked letter to the screen. */
  backspace() {
    const tile = this.tray.pop();
    if (!tile) return false;
    tile.state = 'falling';
    tile.asLetter = null;
    return true;
  }

  /** Empty the whole tray back onto the screen. */
  clearTray() {
    while (this.tray.length > 0) this.backspace();
  }

  trayWord() {
    return this.tray.map((t) => t.asLetter ?? t.letter).join('').toLowerCase();
  }

  /** Submit the tray as a word. Returns an event mask. */
  submitWord() {
    if (this.screen !== SCREEN_PLAY || this.paused) return 0;
    const word = this.trayWord();
    if (word.length < MIN_WORD) {
      this.message = `Too short — words need ${MIN_WORD}+ letters`;
      this.messageT = 1.6;
      this.shakeT = 0.35;
      return EVENT_BAD;
    }
    if (!isWord(word)) {
      this.message = `"${word.toUpperCase()}" is not in the word list`;
      this.messageT = 1.6;
      this.shakeT = 0.4;
      this.combo = 0;
      this.clearTray();
      return EVENT_BAD;
    }
    let letters = 0;
    for (const t of this.tray) letters += t.value;
    const points = Math.round(letters * lengthBonus(word.length) * comboBonus(this.combo + 1));
    this.score += points;
    this.combo += 1;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.wordsFound += 1;
    this.wordsThisLevel += 1;
    if (points > this.bestWordPoints || word.length > this.bestWord.length) {
      this.bestWord = word;
      this.bestWordPoints = points;
    }
    let events = EVENT_WORD;
    let message = `+${points}  ${word.toUpperCase()}`;
    if (this.combo >= 3) message += `  COMBO x${this.combo}`;
    // A rush target spelled in time pays its bonus on top.
    if (this.rush && word === this.rush.target) {
      this.score += RUSH_BONUS;
      message += `  RUSH +${RUSH_BONUS}!`;
      this.rush = null;
      events |= EVENT_RUSH;
    }
    this.message = message;
    this.messageT = 1.8;
    for (const t of this.tray) {
      t.state = 'popping';
      t.popT = 0.35;
      this.burst(t.x + TILE.size / 2, t.y + TILE.size / 2, '#ffd94d', 8);
    }
    this.tray = [];
    this.hint = null;
    if (this.wordsThisLevel >= LEVEL_WORDS) {
      this.wordsThisLevel = 0;
      this.level += 1;
      this.message = `LEVEL ${this.level} — letters fall faster!`;
      this.messageT = 2;
      events |= EVENT_LEVEL;
    }
    this.rushWords += 1;
    if (this.rush === null && this.rushWords >= RUSH_EVERY) {
      this.rushWords = 0;
      this.startRush();
    }
    return events;
  }

  /** Offer a rush target: a 4–6 letter word to spell within RUSH_SECONDS. */
  startRush() {
    const pool = WORDS.filter((w) => w.length >= 4 && w.length <= 6);
    const target = pool[int(this.rng, pool.length)];
    this.rush = { target, timeLeft: RUSH_SECONDS };
    // Deal the target's letters next, so the rush is always spellable.
    const letters = [...target.toUpperCase()];
    for (let i = letters.length - 1; i > 0; i -= 1) {
      const j = int(this.rng, i + 1);
      [letters[i], letters[j]] = [letters[j], letters[i]];
    }
    this.dealQueue.unshift(...letters);
  }

  /** Highlight a word the player can spell right now. Costs HINT_COST. */
  useHint() {
    if (this.screen !== SCREEN_PLAY || this.paused) return 0;
    if (this.score < HINT_COST) {
      this.message = `A hint costs ${HINT_COST} points`;
      this.messageT = 1.6;
      return EVENT_BAD;
    }
    const found = findWord(this.visibleLetters(), (ch) => LETTER_VALUE[ch] ?? 1);
    if (found === null) {
      this.message = 'No word on screen right now — wait for letters';
      this.messageT = 1.6;
      return EVENT_BAD;
    }
    this.score -= HINT_COST;
    this.hint = found.toUpperCase();
    this.hintT = 4;
    this.message = `Hint: try ${this.hint}`;
    this.messageT = 2;
    return EVENT_HINT;
  }

  burst(x, y, color, n) {
    for (let i = 0; i < n; i += 1) {
      const angle = this.rng() * Math.PI * 2;
      const speed = 60 + this.rng() * 140;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        life: 0.5 + this.rng() * 0.3,
        max: 0.8,
        color,
        size: 3 + this.rng() * 4,
      });
    }
    if (this.particles.length > 220) this.particles.splice(0, this.particles.length - 220);
  }

  loseLife() {
    this.lives -= 1;
    this.combo = 0;
    this.ground = [];
    this.flashT = 0.5;
    this.shakeT = 0.5;
    this.message = this.lives > 0 ? 'Ground full — a life lost!' : '';
    this.messageT = 1.8;
    if (this.lives <= 0) {
      this.screen = SCREEN_OVER;
      this.over = true;
      return EVENT_OVER | EVENT_LIFE;
    }
    return EVENT_LIFE;
  }

  step(dt) {
    if (this.screen !== SCREEN_PLAY || this.paused) {
      // Particles still settle on the title and game-over screens.
      this.updateParticles(dt);
      return 0;
    }
    this.elapsed += dt;
    let events = 0;
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = this.spawnInterval();
      this.spawnTile();
    }
    if (this.rush) {
      this.rush.timeLeft -= dt;
      if (this.rush.timeLeft <= 0) {
        this.message = `Rush over — "${this.rush.target.toUpperCase()}" got away`;
        this.messageT = 1.8;
        this.rush = null;
      }
    }
    // Falling tiles: move, land on the ground, or finish popping.
    for (let i = this.tiles.length - 1; i >= 0; i -= 1) {
      const t = this.tiles[i];
      if (t.state === 'falling') {
        t.y += t.speed * dt;
        if (t.y + TILE.size >= FIELD.groundY) {
          t.state = 'ground';
          this.ground.push(t.letter);
          this.tiles.splice(i, 1);
          if (this.ground.length > GROUND_MAX) events |= this.loseLife();
        }
      } else if (t.state === 'popping') {
        t.popT -= dt;
        if (t.popT <= 0) this.tiles.splice(i, 1);
      }
    }
    if (this.messageT > 0) this.messageT -= dt;
    if (this.shakeT > 0) this.shakeT -= dt;
    if (this.flashT > 0) this.flashT -= dt;
    if (this.hintT > 0) {
      this.hintT -= dt;
      if (this.hintT <= 0) this.hint = null;
    }
    this.updateParticles(dt);
    return events;
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }
}
