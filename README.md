# Three Pedals

A 3D driving game and an 8-minute film, one lap of the Nürburgring, that compare three six-speed 911s: a 2027 Carrera T (`PVGSCC12`), a 2027 Carrera S with MT Package, and a 2027 GT3 manual (`PVKA5UT6`). Drive them on Highway 1 at Big Sur, Tail of the Dragon, the full Nürburgring Nordschleife, Laguna Seca, Sebring, VIR and Road America. Press Play and steer: in Easy the car does the rest, and holding the gas or brake overrides it. Switch to Manual while you drive and the gas, brake and gears are yours. The podium ranks them by driving experience per dollar.

Plain JavaScript and Three.js. There is no build step for the web version.

## Run it
```bash
node dev/serve.mjs        # http://localhost:8080
```

## Work on it
```bash
npm install && npx playwright install chromium
npm test                  # parse and asset check, then browser runs: home, phone, drive, podium, sound, keys, the menu, changing roads, full laps, Easy mode
npm run laps              # lap times and value ranking, no browser
npm run mac               # builds "Three Pedals.app" in build/mac/out
```

## Find your way around
| Where | What |
|---|---|
| `AGENTS.md` | Start here if you are an AI agent. `CLAUDE.md` points to it. |
| `index.html`, `css/`, `js/`, `assets/` | The game, exactly as it is served |
| `mac/` | The Mac app wrapper and its build |
| `ios/` | The iPhone and iPad app wrapper and its build |
| `icons/` | Makes both app icons from one picture; `pedals/` keeps the first icon |
| `dev/` | Preview pages, screenshots and browser tests |
| `tools/` | How each asset was made: bodies, roads, ground, cabins, sound, photo capture |
| `reference/` | Porsche's pictures of the three cars and the two build PDFs |
| `docs/` | Architecture, decisions, data sources, status |
| `prompts/` | Every request that shaped the game, and ready-to-use prompts for what could come next |

The pictures in `reference/`, `assets/photos/`, `assets/cabin_*`, `assets/wheel_*`, `assets/side_*` and `assets/skin_*` are Porsche's or made from Porsche's. Not made or endorsed by Porsche.
