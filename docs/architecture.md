# Architecture

The apps are built from two halves.

1. **Make the data.** `native/export.sh` opens the builders in `js/` in a hidden browser and writes roads, trees and cars into `build/native`. `native/tools/*.mjs` write the facts, looks and menu data. `native/bake.sh` turns pictures into the graphics chip's own format.
2. **Run the game.** `native/` reads those packs. Each frame: step the race and the physics, pose the cars, move the camera, draw, then hand a snapshot to the menus. `docs/native-engine.md` has the parts.

| Folder | Does |
|---|---|
| `native/core/` | `physics` tyres, load, turbo, clutch, gears and slides; `stance` the body on its springs: lean, dive, squat and what each wheel carries; `easy` the car's own gas and brakes; `race` rivals, contact, slipstream and clean bends; `guide` the painted line; `track` the road, `rail` cars on a fixed line |
| `native/sound/` | `flat6` the engine, `knock` crashes and rubbing, `tyre` one voice for each wheel, `synth` the mix |
| `native/src/` | Modes, light, trees, cars, cameras, test robot |
| `native/app/` | Menus and gauges in SwiftUI |
| `native/tools/sim.cpp` | Drives without a picture: `bash native/sim.sh` |

## `js/`: the facts and the builders

| Module | Does |
|---|---|
| `specs.js` | Published figures, torque curves and gear ratios for each car |
| `rail.js` | Cars that follow the racing line for the film and as rivals. Grip is scaled so the S and GT3 match their real Ring laps |
| `track.js` | Road geometry and racing line. No Three.js, so it also runs in Node |
| `looks.js` | What makes each road look and behave like itself: kerb and tarmac colours, grass, run-off grip |
| `solid.js` | What a car can hit, the wall ends turned away from the road, and the barricades at both ends of an open road |
| `circuit.js` | Kerbs, walls, tyre stacks, bridges, boards, grandstands and palms at the four American circuits |
| `coast.js` | The sea, and the concrete arch bridges on Highway 1 |
| `road.js`, `terrain.js`, `flora.js`, `props.js`, `world.js` | Road surface and markings, ground from elevation and aerial photos, trees and grass, buildings and barriers, and the scene that holds them |
| `carnet.js` | Loads the measured bodies (`body_*.json`, `skin_*.webp`) and builds the mesh |
| `carskin.js` | Shader code that decides paint, glass, lens or trim at each point of the skin |
| `carbody.js` | Assembles a car: skin, glass, interior shapes, wheels, paint colours, live reflections |
| `carparts.js` | Mirrors, arch liners, lip, sills, GT3 wing |
| `cardetail.js` | Headlamps, open intakes, light bar, rear badges, engine lid fins, tailpipes, wipers, seats, driver |
| `wheelcast.js`, `wheels.js` | Wheel faces and calipers as solid castings, then tyres, discs, centre locks and the assembly |
| `film.js` | The film: `lap()` is the one people watch, `script()` the earlier one over three roads |
| `roi.js`, `evidence.js` | Value model, and every quote, video, lap and source |
| `controls.js` | Key bindings and presets |
| `outlines.js` | Small road drawings and lengths for the start screen, made by `tools/assets/outlines.mjs` |
| `screens.js` | Names, badges and small tables the menus show |

`assets/geo/*.json` holds each road's centreline and terrain heights. `ortho_*` are aerial tiles, `mask_*` say what grows where.
