# Lantern Deep — the cartographer's maze

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/jajanb923-netizen/lantern-deep-best-maze-game/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/jajanb923-netizen/lantern-deep-best-maze-game/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

An original maze game for the make.fun
[best-maze-game-20261212-1200](https://make.fun/bounty/best-maze-game-20261212-1200)
bounty. Five seeded mazes lie below an old gatehouse — the Mossy Gatehouse, the
Flooded Archive, the Ember Vault, the Crystal Hollow and the Star Observatory.
You are the cartographer: your parchment map only fills in where your own feet
have been, the brass keys hide in the dead ends, and the exit gate stays locked
until every key is held. Wrong turns cost clock, lantern oil and steps, and all
three are counted on the panel beside the map.

- **The maze you can see:** chunky carved-stone walls with lit rims, torches,
  and theme decoration per depth (moss and mushrooms, shimmering puddles, ember
  cracks, crystals, star inlay), with a lantern fog that shrinks as oil burns.
- **A way out worth finding:** a tall brass EXIT gate with key pips and a padlock;
  once the keys are held it opens, glows, and is starred on your map.
- **A map that fills as you go:** explored corridors ink onto parchment with a
  compass rose, entrance, key markers, your chalk crosses and a map percentage.
- **A run timed and counted:** time left, elapsed, steps this depth, par (the
  shortest way out), score, shard combo, hearts, oil and dash stamina.
- **Depth and tools:** dash with stamina, drop chalk on dead ends you have tried,
  fire a flare to reveal the map and stun wisps, collect map ink to fill the
  parchment, and face wisps down — they fear the lantern's face and only hunt
  from behind. Spike traps run on a timer; a clicked route pauses at raised
  spikes instead of walking into them.
- **Feel and polish:** smooth tile-to-tile movement with a swinging lantern and
  scarf, particles, floating score text, screen shake, procedural WebAudio
  (footsteps, key chimes, a deepening drone) — no audio files, no network.

## Controls

- **WASD / arrow keys** — move (most recent key wins, corners feel instant)
- **Mouse click** on a mapped tile — walk the shortest known route there
- **Shift** — dash (drains stamina) · **E** — flare · **C / right-click** — chalk mark
- **M** — sound on/off · **P / Esc** — pause · **R** — restart depth · **Enter** — advance screens

## Play

```sh
node serve.ts
# open http://localhost:8080
```

Static files under `game/`; opens in desktop Chrome and plays offline with no
network request. `main.ts` hands the entry in: it copies `game/` and
`screenshots/` to `/output` and writes `dossier.json` with the kit's
`vendor/makefun-game.ts`.

## Screenshots

Real renders of the game's own code, staged by its own rules from fixed seeds
(`?shot=cover&seed=2340`, `?shot=archive`, `?shot=hollow`, `?shot=win` — the
autopilot walks to keys, shards and the exit through the real rules, so the map
fill, clock and step counts are honestly earned).
