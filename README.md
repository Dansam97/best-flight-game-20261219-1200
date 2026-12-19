# Saffron Sky Courier

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/Dansam97/best-flight-game-20261219-1200/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/Dansam97/best-flight-game-20261219-1200/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

An entry for the [make.fun best flight game bounty](https://make.fun/bounty/best-flight-game-20261219-1200).
New to make.fun? Join with referral code **p62m1pd8**.

## The game

You fly the orange post plane of the Lantern Post over a hand-drawn
archipelago: a turquoise coast and harbour town to port, a winding river
through patchwork fields below, pine ridges and island silhouettes ahead.
Thread every bamboo hoop strung with paper lanterns, mind your fuel and the
crosswind, then grease the landing on island runway 09.

Three sorties of rising difficulty:

1. **Dawn Lanterns** — six generous rings in calm morning air.
2. **River Post** — eight lower rings, a crosswind, less fuel.
3. **Dusk Final** — ten tight rings at sunset with the lamps lit.

Climbing bleeds airspeed, banking turns the nose, and flying slowly stalls
the wing — throttle and turn discipline decide whether the post gets
through. Clip a hoop and the hull suffers; run dry and you glide; arrive
over the strip too fast or wing-low and the sortie ends in the fields.

## Controls

| Input | Action |
| --- | --- |
| ← → or A / D | Bank and turn |
| ↑ ↓ or W / S | Climb and dive |
| Shift / Ctrl (or + / −) | Throttle up / down |
| Mouse | Steer (move to bank and pitch), wheel for throttle, click to start |
| C | Chase / cockpit camera |
| P or Esc | Pause |
| R | Restart the sortie |
| M | Mute |
| Enter / Space | Take off, next sortie, retry |

The HUD and the lit instrument panel always show altitude, speed and
heading, plus fuel, hull, score, sortie time and the wind.

## Running it

The game is plain static files with no build step and no network requests.
Serve the `game/` folder with any static server and open it in desktop
Chrome, for example:

```sh
cd game && python3 -m http.server 8080
# then open http://localhost:8080
```

All art is drawn in code on a canvas and every sound — the puttering radial
engine, slipstream wind, lantern chimes — is synthesized with WebAudio.
Nothing is loaded from the network.

## Layout

- `game/index.html` — the page; loads the stylesheet and five scripts.
- `game/src/world.js` — the archipelago: coast, river, fields, town,
  lighthouse, lantern rings, runway 09, clouds.
- `game/src/aircraft.js` — the post plane, cockpit view, lit gauges.
- `game/src/hud.js` — altitude/speed/heading HUD, title and end cards.
- `game/src/audio.js` — synthesized engine, wind and chimes.
- `game/src/main.js` — flight model, missions, input, render loop.
- `main.ts` — copies `game/` and `screenshots/` to the output directory
  and writes `dossier.json` with the vendored `vendor/makefun-game.ts`.
- `screenshots/` — real renders of the game, cover first.

## License

MIT — see [LICENSE](LICENSE).
