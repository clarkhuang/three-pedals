# Three Pedals: guide for AI agents

Read this first. It is the only instruction file; `CLAUDE.md` imports it.

## What the owner wants
A game that helps them choose which 911 to buy, and feels like an action film while doing it. Realism comes first: real specs, real roads, believable sound, cars that look like the photos. Their requests are in `prompts/history.md`, word for word. Read them before a big change.

## Shape of the code
The game is native: `native/`, C++ and SwiftUI on Wicked Engine, for Mac and iPhone. Start at `docs/native-engine.md`. The web game it grew from was removed on 24 December 2026; it is in the history at commit `50a6d35`.

- `native/core` drives: physics, Easy, the race. It knows nothing of the engine, so `bash native/sim.sh` can run whole races without a picture.
- `js/` is no longer a game. It holds the facts and the builders that `native/export.sh` turns into the packs the apps carry: specs, quotes, value model, key presets, film shots, road shapes, trees, car bodies. `docs/architecture.md` has one line on every file.
- Units are metres, seconds, radians. +z is forward, +y up, **+x is the car's left**. Car ids are `t`, `s`, `g`; road ids are `bigsur`, `drag`, `ring`, `laguna`, `sebring`, `vir`, `roadamerica`.
- Car facts live only in `js/specs.js`. Quotes, videos, laps and sources live only in `js/evidence.js`. The value model is `js/roi.js`.
- Code is dense on purpose: long lines, short names, a comment where the reason is not obvious. Match it.

## House rules
- No code file over 1000 lines, no file over 1 MB. `npm run check` reports both.
- No co-author trailers on commits.
- Do not add safeguards to code or instructions without asking the owner.
- Published figures need a source in `js/evidence.js`. Say so in the game when something is simulated or a judgement.

## See what you changed
Tests that pass say little about how a car looks. Take a picture and look at it.
```bash
bash native/sheet.sh name "drive sebring t easy 1500; follow 1; run 6; shot a"   # the game, one or more pictures on a sheet in dev/out/n
bash native/ui.sh name "home t; run 2; shot a"                                   # the same with menus and gauges
node dev/shot.mjs "car.html?c=t" dev/out/a.png "4,1.3,6.5|0,.55,0|30"            # a car's shape alone: camera|target|field of view
bash tools/body/compare.sh t A fl rl                                             # Porsche photo beside the shape, same camera
```
More in `.claude/skills/look`.

## Common jobs
| Job | Go to |
|---|---|
| Reshape or repaint a car, add a car | `docs/body-pipeline.md`, skill `rebuild-bodies` |
| Add a road or circuit | `docs/add-a-track.md` |
| Change keys or presets | `js/controls.js`, then `bash native/app/build-ui.sh --check` |
| Change a wheel or caliper | `js/wheelcast.js`, then `bash tools/body/wheels.sh` |
| Tune handling or lap times | `js/specs.js`, `native/core/physics.cpp` and `stance.cpp` (the body on its springs), then `npm run validate`, `npm run feel`, `npm run manual` and `npm run laps` |
| Tune Easy mode, the rivals or the painted line | `native/core/easy.cpp`, `race.cpp`, `guide.cpp`, then `npm run easy` and `npm run race` |
| Change engine or contact sounds | `native/sound`, `docs/sound.md` |
| Change trees, ground or road light | `native/tools/trees.js`, `js/looks.js`, `native/shaders/tpSurface.hlsli` and `tpSun.hlsli`, then export and bake |
| Edit the film | `js/film.js` (shot list), `native/src/rig.cpp` (cameras) |
| Change scores or costs | `js/roi.js`; the menus' sliders use the same numbers |
| Ship the Mac or iPhone app | skill `release`, `docs/releasing.md` |
| See what is planned | `docs/roadmap.md` |

## Before you finish
Run `npm test`. Look at pictures of what you changed. Update `docs/status.md` if a known limit changed, add a line to `docs/decisions.md` if you chose between real alternatives, and add the owner's request to `prompts/history.md`.
