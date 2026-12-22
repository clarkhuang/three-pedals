# Architecture

`index.html` -> `js/main.js` -> everything else. Each frame: step physics or rails, pose the cars, move the camera, refresh one face of the reflection cube, render through the film pipeline, then update HUD and sound.

| Module | Does |
|---|---|
| `main.js` | Boot, loop, modes, car placement, resolution scaling, `api` used by the UI and the tests |
| `specs.js` | Published figures, torque curves and gear ratios for each car |
| `physics.js` | `Car` (four-wheel model: tyres, load transfer, turbo lag, clutch, six gears) and `Driver` (AI) |
| `rail.js` | Cars that follow the racing line for the film and as rivals. Grip is scaled so the S and GT3 match their real Ring laps |
| `track.js` | Road geometry and racing line. No Three.js, so it also runs in Node |
| `looks.js` | What makes each road look and behave like itself: kerb and tarmac colours, grass, run-off grip |
| `circuit.js` | Kerbs, walls, tyre stacks, bridges, boards, grandstands and palms at the four American circuits |
| `coast.js` | The sea, and the concrete arch bridges on Highway 1 |
| `easy.js`, `guide.js` | Easy mode: the car does gas, brakes and gears while the player steers, and gives way to the player's own pedals, plus brake-on-lift for manual, and the painted line on the road |
| `road.js`, `terrain.js`, `flora.js`, `props.js`, `world.js` | Road surface and markings, ground from elevation and aerial photos, trees and grass, buildings and barriers, and the scene that holds them |
| `carnet.js` | Loads the measured bodies (`body_*.json`, `skin_*.webp`) and builds the mesh |
| `carskin.js` | Shader code that decides paint, glass, lens or trim at each point of the skin |
| `carbody.js` | Assembles a car: skin, glass, interior shapes, wheels, paint colours, live reflections |
| `carparts.js` | Mirrors, arch liners, lip, sills, GT3 wing |
| `cardetail.js` | Headlamps, open intakes, light bar, rear badges, engine lid fins, tailpipes, wipers, seats, driver |
| `wheelcast.js`, `wheels.js` | Wheel faces and calipers as solid castings, then tyres, discs, centre locks and the assembly |
| `cabin.js` | Driver's view: Porsche's dashboard picture with live gauges, wheel and mirror |
| `cameras.js`, `film.js` | Shot types, and the film: `lap()` is the one people watch, `script()` the earlier one over three roads |
| `post.js` | HDR, haze, motion blur, depth of field, bloom, exposure, colour grade |
| `audio.js`, `engine-worklet.js` | Sound mix, and the synthesised flat-six |
| `roi.js`, `evidence.js` | Value model, and every quote, video, lap and source |
| `controls.js` | Key bindings, presets and the Settings window |
| `menu.js` | The glass tab and pull-down panel while driving or watching the film |
| `outlines.js` | Small road drawings and lengths for the start screen, made by `tools/assets/outlines.mjs` |
| `ui.js`, `hud.js`, `input.js`, `photos.js`, `podium.js` | Menus, gauges, controls, photo viewer, podium scene |

`assets/geo/*.json` holds each road's centreline and terrain heights. `ortho_*` are aerial tiles, `mask_*` say what grows where.
