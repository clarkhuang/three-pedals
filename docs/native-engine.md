# Native engine: the plan for 2.0

The owner asked on 23 December 2026 to drop the web version and build only for iPhone, iPad and Apple silicon Macs, on the best open source rendering engine for a realistic driving game, with Gran Turismo and Grand Theft Auto as the standard.

**Choice: [Wicked Engine](https://github.com/turanszkij/WickedEngine) 0.72.156, MIT licence, C++.** Built, run and compared with 1.5.0 on 23 December 2026, starting with Sebring as the owner asked. It passed on the Mac, so all of 2.0 is built on it. It has not yet run on a real iPhone.

## Why
Read from each project's own code and releases on 23 December 2026.

| Engine | Licence | On Apple hardware | Verdict |
|---|---|---|---|
| Wicked 0.72.156 | MIT | Its own Metal 4 renderer for Mac and iOS. Turns on hardware ray tracing and mesh shaders where the chip has them. Lists ray traced reflections, shadows and ambient occlusion, several kinds of global illumination, clear coat, virtual textures, terrain, vehicle physics | **First choice** |
| Godot 4.8 | MIT | Metal renderer with MetalFX upscaling, HDR and area lights. Ray tracing is refused: "not currently supported by the Metal driver" (`rendering_device_driver_metal.cpp`) | Fallback. Best tools and biggest community |
| Filament 1.82 | Apache 2.0 | Metal on Mac and iOS, excellent car paint. A renderer only, and no ray tracing listed | Second fallback |
| O3DE 2610 | See its repo | Metal, but open reports of iPhone hangs and lifecycle problems in December 2026 | No |
| Unreal 5.9 | Not open source | Strongest on a Mac. Its Lumen page says the mobile renderer does not support Lumen | Outside the brief |

Reflections decide it. A car is mostly a mirror, and ray traced reflections are the largest single step from what we have towards Gran Turismo. (Written when the engine was chosen. The game does without them now, because the graphics chip gave up on them.)

## Risks
- Nearly all of Wicked is one person's work. We pin a version.
- It needs Metal 4, so iOS 26 or later and roughly iPhone 12 or later. The app today accepts iOS 17.
- Its iPhone sample is minimal, and how fast it runs on a phone is unknown.
- Apple's MetalFX headers are in its source, but we found no use of them in the renderer. It has AMD's FSR 2; whether that works on Metal is untested.
- An engine does not make a model. Cars, trees and trackside have to be remade, and that is most of the work.

## What carries over
Road lines and terrain heights (`assets/geo`), aerial photos, building outlines, published specs, evidence and value model, lap times to check against, the fitted body shapes as a measured guide, and the design of Easy, the menu and the film. Physics and sound were rewritten in C++ and matched the JavaScript numbers before that code was removed. The Three.js drawing code does not carry over.

## The code
`native/` holds everything; the roads, cars and menus' data are exported from the builders and facts in `js/`.

| Where | What |
|---|---|
| `native/fetch.sh` | Gets the engine at its pinned version, applies `engine.patch`, links our shaders in |
| `native/export.sh`, `native/tools/` | Turns the cars, roads, trees and cabins into packs under `build/native` |
| `native/src/` | `game` the modes, `stage` the light and picture, `pack` materials, `forest` trees and grass, `carmodel`, `cabin`, `rig` cameras, `pace` picture quality, `robot` test scripts |
| `native/core/`, `native/sound/` | Physics, Easy, the race against the rivals (`race`), the painted line (`guide`), engine sound, contact sound (`knock.h`) and tyre sound (`tyre.h`) |
| `native/app/` | Menus in SwiftUI, shared by Mac and iPhone |
| `native/shaders/` | Road and ground surfaces, sun through leaves and cloud shadows (`tpSun`), sky, haze, film grade, motion blur |
| `native/sim.sh` | Drives without a picture: published figures, laps, Easy, whole races, Manual with the help on and off (`manual`), what the car does at its limit (`feel`), drifting, blows at a wall (`bump`), the reverse gear (`gearR`), backing out of walls in Easy (`back`), ten minutes of random pedals a car and road (`monkey`), and thousands of runs at every wall to see that none gets through (`walls`) |
| `native/mac/`, `native/ios/` | The two hosts |

```bash
bash native/fetch.sh && bash native/build.sh engine && bash native/build.sh game
bash native/sheet.sh name "drive sebring t easy; run 6; shot a"   # pictures in dev/out/n
bash native/ui.sh name "home t; run 2; shot a"                    # the same with the menus on top
```

## Picture quality follows the hardware
`native/src/pace.*`. At start the game reads the chip and its number of graphics cores and picks one of a ladder of steps, from a small picture with plain shadows to a full one with fine ones. None traces rays since 24 December 2026 (`docs/decisions.md` 62). While driving it reads how long the chip really worked on each picture. Over budget, it goes down a step and leaves the slow one alone for a while; with room to spare, it climbs again. iPhones stop at level 1, for their memory. `TP_POWER=.3` pretends to be a machine with that share of an M4 Pro. A Mac starts no lower than 2.1 megapixels (`START`), because its screen shows the blur, but goes lower if it falls behind: first level 0, with shadows from two cascades instead of three and none past 200 metres, solid trees only within 18 metres and lighter cars, then fewer pixels, down to 0.9 megapixels (`FLOOR`). The log says every ten seconds which step it is on and how long the chip worked.

Memory: model files are read where they lie on the disk (`Mapped` in `native/src/pack.h`), so they do not count against the app. On a phone the copies of the models the engine keeps after giving them to the chip are dropped (`tidy` in `native/src/stage.cpp`), except the ground that grass grows from. To drop a list use `swap`: `= {}` keeps its memory.

## Finding stutters
An average hides them. `EXTRA="--ui --time" bash native/play.sh "drive ring t easy; follow .01; run 1; time ring 5000"` drives in real time without waiting for the screen, and logs the slowest picture, how many came later than 22 ms, and where each one was. Run it on several roads after any change to what is drawn or how often. Up to Mac 16 one picture in thirty took 25 to 130 ms because the reflections were redrawn whole (`docs/decisions.md` 68). Watch for a rhythm: it points to the timer behind it. With this Mac's display asleep, about once in 100 seconds two pictures take 0.1 s each, because macOS is slow to hand back canvases for the gauges; with it on (`caffeinate -d -u -t 110`) that did not happen in 11,500 pictures.

## Made ahead of time
`bash native/bake.sh`, after `export.sh`, writes a ready-made `.dds` beside every picture and a `.lod` beside every car. A `.lod` holds two lighter versions of each large car part, used at a distance and in shadows. Wheels keep more detail than the body, and the tail lights are never thinned, because both looked wrong when they were. Without these files the game still runs, but makes the lighter cars while loading, 1 to 1.7 s longer to read the cars on an M4 Pro.

## Not done
- A real iPhone. The iPhone code was run here as a Mac app, with the iPhone shaders. Speed, heat and memory on a phone are unknown. It starts on an iPhone 12 or later, and an iPhone 15 Pro or later is the sensible minimum (`decisions.md` 44). No simulator has Metal 4, so the game closes at once there; `native/app/build-ui.sh --phone` runs its screens on simulators with a stand-in game.
- The cars are still the 1.x bodies with new materials and light. Real panels, lamps with depth and a cabin you can look around come next.
- Trees and spectators are still simple close up.

## Where it is going
The plan is in `docs/roadmap.md`. The owner's standing goal: "Like a real movie. Fast and the Furious style car chases. Another goal to eventually get to iteratively". In order: cameras that chase, shake and duck behind traffic; other cars that block, dive and swap paint; traffic and near misses on the public roads; smoke, sparks, dust and debris; then staged chases with a beginning and an end.
