// Everything the player sees, drawn on one canvas in a fixed 1280x720
// logical field that scales to the window. Three screens: title (with the
// rules, controls and twist, so the first screenshot carries them), play
// (lanes, falling tiles, tray, ground pile, rush banner) and game over.

import { FIELD, LANES, LANE_X0, LANE_WIDTH, TILE, PALETTE, FONT, LETTER_VALUE } from './config.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './world.js';

export const SCREEN_TITLE_ID = 'title';
export const SCREEN_PLAY_ID = 'play';
export const SCREEN_OVER_ID = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = '700') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawTile(ctx, x, y, letter, opts = {}) {
  const size = opts.size ?? TILE.size;
  const scale = opts.scale ?? 1;
  const alpha = opts.alpha ?? 1;
  const w = size * scale;
  const h = size * scale;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x + size / 2, y + size / 2);
  ctx.scale(scale, scale);
  ctx.translate(-size / 2, -size / 2);
  const wild = letter === '*';
  roundRect(ctx, 0, 0, size, size, 10);
  ctx.fillStyle = wild ? PALETTE.wild : PALETTE.tile;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = wild ? '#c9a227' : PALETTE.tileEdge;
  ctx.stroke();
  if (wild) {
    text(ctx, '★', size / 2, size / 2 - 4, 30, PALETTE.wildText);
    text(ctx, 'any', size / 2, size - 12, 11, PALETTE.wildText, 'center', '600');
  } else {
    text(ctx, letter, size / 2, size / 2 - 3, 32, PALETTE.tileText);
    text(ctx, String(LETTER_VALUE[letter] ?? 1), size - 9, size - 11, 12, '#8a7f5c', 'right', '700');
  }
  ctx.restore();
}

function drawLanes(ctx) {
  ctx.strokeStyle = PALETTE.laneLine;
  ctx.lineWidth = 1;
  for (let i = 0; i <= LANES; i += 1) {
    const x = LANE_X0 + i * LANE_WIDTH;
    ctx.beginPath();
    ctx.moveTo(x, 96);
    ctx.lineTo(x, FIELD.groundY);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.fillStyle = '#313a52';
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 3);
}

function drawGround(ctx, world) {
  const size = 30;
  const gap = 5;
  const total = world.ground.length * (size + gap) - gap;
  let x = (FIELD.width - total) / 2;
  for (const letter of world.ground) {
    roundRect(ctx, x, FIELD.groundY + 12, size, size, 6);
    ctx.fillStyle = '#3a435e';
    ctx.fill();
    text(ctx, letter === '*' ? '★' : letter, x + size / 2, FIELD.groundY + 12 + size / 2, 17, '#c8cfdd');
    x += size + gap;
  }
  text(ctx, `GROUND ${world.ground.length}/${10}`, FIELD.width - 24, FIELD.groundY + 27, 13, PALETTE.muted, 'right', '600');
}

function drawHud(ctx, world, best) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, FIELD.width, 64);
  text(ctx, `SCORE  ${world.score}`, 24, 33, 26, PALETTE.text, 'left');
  text(ctx, `LEVEL ${world.level}`, 330, 33, 20, PALETTE.accent, 'left');
  text(ctx, `WORDS ${world.wordsFound}`, 480, 33, 20, PALETTE.text, 'left');
  if (world.combo >= 2) {
    text(ctx, `COMBO x${world.combo}`, 640, 33, 22, PALETTE.gold, 'left');
  }
  text(ctx, `BEST ${Math.max(best, world.score)}`, 900, 33, 20, PALETTE.muted, 'left');
  let hearts = '';
  for (let i = 0; i < 3; i += 1) hearts += i < world.lives ? '♥' : '♡';
  text(ctx, hearts, FIELD.width - 24, 33, 26, world.lives === 1 ? PALETTE.bad : '#ff7d9c', 'right');
}

function drawTray(ctx, world) {
  const y = FIELD.height - 92;
  const size = 58;
  const gap = 6;
  const total = 8 * (size + gap) - gap;
  let x = (FIELD.width - total) / 2;
  roundRect(ctx, x - 14, y - 14, total + 28, size + 28, 12);
  ctx.fillStyle = PALETTE.tray;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = PALETTE.trayEdge;
  ctx.stroke();
  for (let i = 0; i < 8; i += 1) {
    if (i < world.tray.length) {
      const tile = world.tray[i];
      drawTile(ctx, x + i * (size + gap), y, tile.asLetter ?? tile.letter, { size });
      // A wildcard tile shows the letter it stands for, small and gold.
      if (tile.letter === '*') {
        text(ctx, tile.asLetter, x + i * (size + gap) + size / 2, y + size / 2 - 3, 32, PALETTE.wildText);
      }
    } else {
      roundRect(ctx, x + i * (size + gap), y, size, size, 10);
      ctx.fillStyle = '#262e44';
      ctx.fill();
    }
  }
  const word = world.trayWord().toUpperCase();
  text(ctx, word === '' ? 'Type letters to spell a word — Enter submits' : word, FIELD.width / 2, y - 34, 22, word === '' ? PALETTE.muted : PALETTE.text, 'center', '700');
  text(ctx, 'ENTER submit · BACKSPACE undo · H hint (−25) · P pause · M mute', FIELD.width / 2, FIELD.height - 12, 13, PALETTE.muted);
}

function drawRush(ctx, world) {
  if (!world.rush) return;
  const w = 560;
  const x = (FIELD.width - w) / 2;
  roundRect(ctx, x, 72, w, 44, 10);
  ctx.fillStyle = '#3a2a18';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = PALETTE.rush;
  ctx.stroke();
  const left = Math.max(0, Math.ceil(world.rush.timeLeft));
  text(ctx, `RUSH! Spell ${world.rush.target.toUpperCase()} in ${left}s for +150`, FIELD.width / 2, 95, 20, PALETTE.rush);
}

function drawMessage(ctx, world) {
  if (world.messageT <= 0 || world.message === '') return;
  const alpha = Math.min(1, world.messageT);
  ctx.save();
  ctx.globalAlpha = alpha;
  text(ctx, world.message, FIELD.width / 2, 140, 26, PALETTE.gold);
  ctx.restore();
}

function drawHint(ctx, world) {
  if (world.hint === null) return;
  text(ctx, `Hint: try ${world.hint}`, FIELD.width / 2, 168, 18, PALETTE.good, 'center', '600');
}

function drawTitle(ctx, world, best) {
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // A few decorative letters drifting down the sides.
  const deco = ['L', 'E', 'T', 'T', 'E', 'R', 'F', 'A', 'L', 'L'];
  for (let i = 0; i < deco.length; i += 1) {
    const x = 60 + (i % 2) * (FIELD.width - 160);
    const y = 90 + i * 62;
    ctx.save();
    ctx.globalAlpha = 0.16;
    drawTile(ctx, x, y, deco[i], { size: 46 });
    ctx.restore();
  }
  text(ctx, 'LETTERFALL', FIELD.width / 2, 118, 84, PALETTE.gold);
  text(ctx, 'Letters rain down. You catch the words.', FIELD.width / 2, 178, 24, PALETTE.text, 'center', '600');
  // How-to-play panel: the rules, the controls and the twist, on screen.
  const px = FIELD.width / 2 - 430;
  const py = 218;
  roundRect(ctx, px, py, 860, 300, 16);
  ctx.fillStyle = PALETTE.panel;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = PALETTE.trayEdge;
  ctx.stroke();
  text(ctx, 'HOW TO PLAY', FIELD.width / 2, py + 34, 24, PALETTE.accent, 'center', '800');
  const lines = [
    ['THE TWIST', 'Words fall from the sky — you spell with whatever is on screen.'],
    ['TYPE', 'Type a letter to catch its lowest tile. A ★ star tile is any letter.'],
    ['SUBMIT', 'Press ENTER to submit your word. Real words of 3+ letters pop for points.'],
    ['COMBO', 'Chain words without a miss: each chain step pays +25% more.'],
    ['GROUND', 'Letters that reach the ground pile up. A full pile costs a life. 3 lives.'],
    ['RUSH', 'Every 5 words a RUSH target appears — spell it in time for +150.'],
    ['HINT', 'Press H for a hint (−25 points). Longer words pay more: 5 letters ×2, 8 letters ×4.'],
  ];
  let y = py + 74;
  for (const [head, body] of lines) {
    text(ctx, head, px + 30, y, 17, PALETTE.accent, 'left', '800');
    text(ctx, body, px + 140, y, 17, PALETTE.text, 'left', '500');
    y += 30;
  }
  text(ctx, 'ENTER or CLICK to play', FIELD.width / 2, 566, 26, PALETTE.good);
  text(ctx, `Best score: ${best}`, FIELD.width / 2, 606, 18, PALETTE.muted);
  text(ctx, 'Keyboard + mouse · no install · works offline', FIELD.width / 2, 648, 15, PALETTE.muted, 'center', '500');
}

function drawOver(ctx, world, best) {
  ctx.fillStyle = 'rgba(16, 19, 30, 0.88)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'GAME OVER', FIELD.width / 2, 150, 64, PALETTE.bad);
  text(ctx, `SCORE  ${world.score}`, FIELD.width / 2, 240, 40, PALETTE.text);
  const rows = [
    ['Best word', world.bestWord === '' ? '—' : `${world.bestWord.toUpperCase()}  (+${world.bestWordPoints})`],
    ['Words found', String(world.wordsFound)],
    ['Best combo', `x${world.bestCombo}`],
    ['Level reached', String(world.level)],
    ['All-time best', String(Math.max(best, world.score))],
  ];
  let y = 310;
  for (const [head, value] of rows) {
    text(ctx, head, FIELD.width / 2 - 180, y, 22, PALETTE.muted, 'left', '600');
    text(ctx, value, FIELD.width / 2 + 180, y, 22, PALETTE.text, 'right', '700');
    y += 42;
  }
  text(ctx, world.score >= best && world.score > 0 ? 'NEW BEST!' : 'Press ENTER to play again', FIELD.width / 2, 570, 26, PALETTE.gold);
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = this.canvas.clientWidth || FIELD.width;
    const h = this.canvas.clientHeight || FIELD.height;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.dpr = dpr;
  }

  draw(world, best) {
    const ctx = this.ctx;
    const scale = Math.min(this.canvas.width / FIELD.width, this.canvas.height / FIELD.height);
    const ox = (this.canvas.width - FIELD.width * scale) / 2;
    const oy = (this.canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0c0e16';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    ctx.save();
    if (world.shakeT > 0) {
      const mag = 7 * (world.shakeT / 0.5);
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    if (world.screen === SCREEN_TITLE) {
      drawTitle(ctx, world, best);
    } else {
      drawLanes(ctx);
      drawHud(ctx, world, best);
      drawGround(ctx, world);
      // Falling tiles and particles stay below the HUD bar.
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 64, FIELD.width, FIELD.height - 64);
      ctx.clip();
      for (const tile of world.tiles) {
        if (tile.state === 'falling') {
          drawTile(ctx, tile.x, tile.y, tile.letter);
        } else if (tile.state === 'popping') {
          const k = 1 + (0.35 - tile.popT) * 1.6;
          drawTile(ctx, tile.x, tile.y, tile.letter, { scale: k, alpha: tile.popT / 0.35 });
        }
      }
      for (const p of world.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.max);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        ctx.restore();
      }
      ctx.restore();
      drawTray(ctx, world);
      drawRush(ctx, world);
      drawMessage(ctx, world);
      drawHint(ctx, world);
      if (world.screen === SCREEN_OVER) drawOver(ctx, world, best);
      if (world.paused) {
        ctx.fillStyle = 'rgba(16, 19, 30, 0.7)';
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
        text(ctx, 'PAUSED', FIELD.width / 2, FIELD.height / 2 - 20, 56, PALETTE.text);
        text(ctx, 'Press P to resume', FIELD.width / 2, FIELD.height / 2 + 40, 20, PALETTE.muted);
      }
    }
    ctx.restore();
    if (world.flashT > 0) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = `rgba(255, 80, 80, ${0.22 * (world.flashT / 0.5)})`;
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }
}
