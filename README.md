# LETTERFALL — catch the words as they fall

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Rhcuan69/word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Rhcuan69/word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**LETTERFALL** is a word game with a twist: the words fall from the sky.
Letters rain down seven lanes, and you spell with whatever is on screen —
type a letter to catch its lowest tile, build a word in the tray, and press
ENTER to submit it. Real words of 3+ letters pop for points; longer words
pay more, chained words build a combo, and every 5 words a RUSH target
appears — spell it in time for +150. Letters that reach the ground pile up;
a full pile costs a life. Three lives, then game over.

Entry for the [make.fun word game bounty](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

## How to play

| | |
|---|---|
| **Type a letter** | Catch its lowest falling tile into the tray. A gold ★ star tile is any letter. |
| **ENTER** | Submit the word in the tray. Valid words pop their tiles and score. |
| **BACKSPACE** | Put the last picked letter back on the screen. |
| **H** | Hint: highlights a word you can spell right now (−25 points). |
| **P** | Pause. **M** | Mute. |
| **Click** | Click a falling tile to pick it (a ★ asks which letter it stands for). |

**Scoring:** letter points (Scrabble-style values) × length bonus (3 letters
×1, 4 ×1.5, 5 ×2, 6 ×2.5, 7 ×3, 8 ×4) × combo bonus (+25% per chain step,
up to ×3). **Level up** every 6 words: letters fall faster and spawn closer
together. **Rush:** every 5 words a target word appears for 25 seconds —
spell it for +150 on top of its word score.

## Play it

No install, no network — plain static files:

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` from any static server. Keyboard + mouse.

## Screenshots

The three screenshots in `screenshots/` are real renders of this code in a
browser, staged with `?shot=start|play|end&seed=1` (see `shots.json`):
`1-start.jpg` is the title screen with the rules, `2-play.jpg` a round in
progress, `3-end.jpg` the game-over screen. `window.__letterfall` exposes
the world for staging and debugging.

## Files

- `main.ts` — the hand-in program: copies `game/` + `screenshots/` and writes `dossier.json` with the vendored make.fun library.
- `game/index.html` — the page; `game/src/` holds one job per file: `config.js` (tuning), `words.js` (the 3,795-word dictionary), `random.js` (seeded RNG), `world.js` (rules), `input.js` (keyboard/mouse), `render.js` (drawing), `audio.js` (WebAudio bleeps), `shots.js` (screenshot scenes), `main.js` (game loop).
- `vendor/makefun-game.ts` — the dossier library, unchanged from the kit.
- `serve.ts` — a tiny static server for local play.

## License

MIT — see [LICENSE](LICENSE).
