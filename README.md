# Three Pedals

A 3D driving game and an 8-minute film, one lap of the Nürburgring, that compare three six-speed 911s: a 2027 Carrera T (`PVHL67U0`), a 2027 Carrera S with MT Package, and a 2027 GT3 manual (`PVKA5UT6`). Drive them on Highway 1 at Big Sur, Tail of the Dragon, the full Nürburgring Nordschleife, Laguna Seca, Sebring, VIR and Road America. Press Play and steer: in Easy the car does the rest, and holding the gas or brake overrides it. Switch to Manual while you drive and the gas, brake and gears are yours. The podium ranks them by driving experience per dollar.

A native app for Apple silicon Macs and iPhone, in C++ and SwiftUI on the open source [Wicked Engine](https://github.com/turanszkij/WickedEngine). It needs macOS or iOS 26.

## Build it
```bash
npm install && npx playwright install chromium                                              # for the tools that make the roads and cars
bash native/fetch.sh && bash native/build.sh engine                                         # the engine, once
bash native/export.sh all && node native/tools/export.mjs trees && bash native/bake.sh      # roads, cars and pictures
bash native/build.sh game                                                                   # the game
bash native/pack.sh                                                                         # "Three Pedals.app" in build/native/mac
npm test                                                                                    # file check, published figures, Easy mode on all seven roads
```

## Find your way around
| Where | What |
|---|---|
| `AGENTS.md` | Start here if you are an AI agent. `CLAUDE.md` points to it. |
| `native/` | The game: driving, sound, picture, menus, and the Mac and iPhone hosts |
| `js/`, `assets/` | What the game is made from: car facts, quotes, value model, film shots, and the builders of roads, trees and cars |
| `icons/` | Makes both app icons from one picture; `pedals/` keeps the first icon |
| `dev/` | The file check, and a preview page for a car's shape |
| `tools/` | How each asset was made: bodies, roads, ground, cabins, sound, photo capture |
| `reference/` | Porsche's pictures of the three cars and the two build PDFs |
| `docs/` | Architecture, decisions, data sources, status, roadmap |
| `prompts/` | Every request that shaped the game, and ready-to-use prompts for what could come next |

The pictures in `reference/`, `assets/photos/`, `assets/cabin_*`, `assets/wheel_*`, `assets/side_*` and `assets/skin_*` are Porsche's or made from Porsche's. Not made or endorsed by Porsche.
