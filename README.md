# The Clockwork Conservatory

[![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/Z66372/spot-difference-02/rank.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/Z66372/spot-difference-02/reward.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)

A spot-the-difference tour of six glasshouses, entered in
[Make the best spot the difference game](https://make.fun/c/best-spot-the-difference-game-20261216-0400)
on [make.fun](https://make.fun).

Each glasshouse — the Fern Grotto, the Orchid Arcade, the Koi Atrium, the
Brass Aviary, the Moonlit Cactus Hall and the Grand Palm Dome — is painted
twice by code: the original and its twin, side by side, with 8–9 differences
hiding in plain sight. A brass counter always shows how many remain, found
differences are ringed in gold on both panels, and the conservatory clock
is ticking: wrong clicks cost 5 seconds.

## How to play

- **Mouse / touch:** click a difference in either picture.
- **Keyboard:** arrow keys (or WASD) move the reticle between panels,
  Enter/Space marks a spot, `H` spends a hint, `L` toggles the magnifying
  lens, `P` pauses, `M` mutes.
- Three firefly hints per glasshouse (−150 pts each), combo bonuses for
  quick finds, star ratings for clean rounds, and a level map with your
  best results. All six glasshouses are open from the start.

## Run it

Static files, no build step, no network requests. Serve `game/` with any
static server, or:

```sh
node serve.ts        # http://localhost:8080
```

`main.ts` is the hand-in program: it copies `game/` and `screenshots/` to
the output directory and writes `dossier.json` with the vendored make.fun
library (`MAKEFUN_OUTPUT_DIR=out node main.ts` locally).

All art is procedural canvas painting (`game/src/art.js`) and all sound is
synthesised with WebAudio (`game/src/audio.js`) — no image or audio assets.

## License

MIT — see [LICENSE](LICENSE).
