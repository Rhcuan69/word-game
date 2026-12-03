// Keyboard and mouse: typing picks letters, Enter submits, Backspace takes
// a letter back, H hints, P pauses, M mutes, Space/Enter starts a game.
// Clicking a falling tile picks it the same way typing its letter does.

import { FIELD, TILE } from './config.js';

export function attachInput(canvas, hooks) {
  const onKey = (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      hooks.confirm();
      return;
    }
    if (key === 'Backspace') {
      event.preventDefault();
      hooks.backspace();
      return;
    }
    if (key === 'Escape' || key.toLowerCase() === 'p') {
      hooks.pause();
      return;
    }
    if (key.toLowerCase() === 'h') {
      hooks.hint();
      return;
    }
    if (key.toLowerCase() === 'm') {
      hooks.mute();
      return;
    }
    if (/^[a-zA-Z]$/.test(key)) hooks.type(key);
  };
  window.addEventListener('keydown', onKey);

  const onClick = (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = FIELD.width / rect.width;
    const scaleY = FIELD.height / rect.height;
    const x = (event.clientX - rect.left) * scaleX;
    const y = (event.clientY - rect.top) * scaleY;
    hooks.click(x, y);
  };
  canvas.addEventListener('click', onClick);

  return () => {
    window.removeEventListener('keydown', onKey);
    canvas.removeEventListener('click', onClick);
  };
}

/** The falling tile under a point, if any (lowest one wins the click). */
export function tileAt(tiles, x, y) {
  let best = null;
  let bestY = -Infinity;
  for (const t of tiles) {
    if (t.state !== 'falling') continue;
    if (x >= t.x && x <= t.x + TILE.size && y >= t.y && y <= t.y + TILE.size && t.y > bestY) {
      bestY = t.y;
      best = t;
    }
  }
  return best;
}
