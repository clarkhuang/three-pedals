# Data sources

| What | From | Terms |
|---|---|---|
| Car builds, prices, equipment | Owner's builds [PVF34RL1](https://porsche-code.com/PVF34RL1) (Carrera T, Vanadium Grey Metallic, SportDesign Package; before it [PVHL67U0](https://porsche-code.com/PVHL67U0), the same car without the package, and for a while [PVGSCC12](https://porsche-code.com/PVGSCC12), that one in Jet Black), [PVKA5UT6](https://porsche-code.com/PVKA5UT6); PDFs in `reference/builds/`. The Carrera S options were chosen by the agent to match, not by the owner | Porsche |
| Car pictures: `reference/`, `assets/photos`, `cabin_*`, `wheel_*`, `side_*`, `skin_*` | Porsche configurator renders | Porsche; personal use |
| Paint colours | The nine Shades and Dreams paints Porsche offers on the 2027 Carrera T, from the [configurator](https://configurator.porsche.com/en-US/mode/model/992182), 24 December 2026. The game's values were tuned by eye until its car matched Porsche's picture of each | Colour reference only |
| `reference/ppf` | The owner's mock-ups of both colours under XPEL Stealth film, the target for the finish | Owner |
| Road centrelines, buildings | OpenStreetMap | ODbL, credit required |
| Heights | Mapzen / AWS Terrain Tiles | Open, credit |
| Heights and walls, Laguna Seca, Sebring, VIR, Road America; heights, Big Sur | USGS 3DEP lidar; walls, fences, bridges from OpenStreetMap | Public domain; ODbL |
| Aerial photos, US | USGS National Map | Public domain |
| Aerial photos, Germany | GeoBasis-DE / LVermGeoRP | dl-de/by-2-0, credit required |
| Skies, trees, surfaces | Poly Haven, listed in `assets/credits.json` | CC0 |
| Reviews, laps, videos, owner threads | Links in `js/evidence.js` | Quoted briefly and linked |
| Three.js, Archivo font | npm | MIT, OFL |

Raw downloads are not stored because they are large. `tools/assets/roads/` and `tools/assets/ground/` hold the scripts that turned them into `assets/`. Raw OpenStreetMap extracts go in `tools/assets/roads/work/`.

`tools/capture/studio.cjs` drives Porsche's live site by clicking fixed positions, so expect to adjust it when the site changes.
