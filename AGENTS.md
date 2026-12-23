# Three Pedals: guide for AI agents

Read this first. It is the only instruction file; `CLAUDE.md` imports it.

## What the owner wants
A game that helps them choose which 911 to buy, and feels like an action film while doing it. Realism comes first: real specs, real roads, believable sound, cars that look like the photos. Their requests are in `prompts/history.md`, word for word. Read them before a big change.

## Two games in one repo
2.0 is native: `native/`, C++ and SwiftUI on Wicked Engine, for Mac and iPhone. Start at `docs/native-engine.md`. The JavaScript below is 1.x: no longer shipped, but still the source of the roads, cars, specs and numbers that `native/export.sh` packs.

## Shape of the code
- No bundler, no framework. `index.html` loads `js/main.js` as a module; Three.js 0.170.0 comes from a CDN import map, and from a local copy in the Mac app.
- `js/main.js` owns the loop and the modes (home, film, drive, podium). `docs/architecture.md` has one line on every module.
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
node dev/shot.mjs "car.html?c=t" dev/out/a.png "4,1.3,6.5|0,.55,0|30"         # car alone: camera|target|field of view
node dev/game.mjs b 1280 720 "api.cut('orbit',{d:5.6,h:.9,a0:2.5,w:0})||6"     # inside the game: script||frames -> dev/out/b0.png
bash tools/body/compare.sh t A fl rl                                           # Porsche photo beside the game, same camera
```
`?test` exposes `window.__t` (`G`, `api`, `frame`, `player`, `sound`). `?lite` lowers detail for machines with no graphics card. `gamehq.mjs` is `game.mjs` at full detail. More in `.claude/skills/look`.

## Common jobs
| Job | Go to |
|---|---|
| Reshape or repaint a car, add a car | `docs/body-pipeline.md`, skill `rebuild-bodies` |
| Add a road or circuit | `docs/add-a-track.md` |
| Change keys or presets | `js/controls.js`, then `node dev/keys.mjs` |
| Change a wheel or caliper | `js/wheelcast.js`, then `bash tools/body/wheels.sh` |
| Tune handling or lap times | `js/specs.js`, `js/physics.js`, then `npm run validate` and `npm run laps` |
| Tune Easy mode or the painted line | `js/easy.js`, `js/guide.js`, then `npm run easy` and `node dev/easy.mjs vir` |
| Change engine sound | `js/engine-worklet.js`, `docs/sound.md`, `node tools/sim/sound.mjs` |
| Edit the film | `js/film.js` (shot list), `js/cameras.js` (shot types) |
| Change scores or costs | `js/roi.js`; the page's sliders use the same numbers |
| Ship the web page or Mac app | skill `release`, `docs/releasing.md` |

## Before you finish
Run `npm test`. Look at pictures of what you changed. Update `docs/status.md` if a known limit changed, add a line to `docs/decisions.md` if you chose between real alternatives, and add the owner's request to `prompts/history.md`.
