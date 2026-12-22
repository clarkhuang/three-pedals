# Data sources

| What | From | Terms |
|---|---|---|
| Car builds, prices, equipment | Owner's builds [PVGSCC12](https://porsche-code.com/PVGSCC12) (Carrera T, Jet Black Metallic; before that [PVHL67U0](https://porsche-code.com/PVHL67U0), the same car in Vanadium Grey), [PVKA5UT6](https://porsche-code.com/PVKA5UT6); PDFs in `reference/builds/`. The Carrera S options were chosen by the agent to match, not by the owner | Porsche |
| Car pictures: `reference/`, `assets/photos`, `cabin_*`, `wheel_*`, `side_*`, `skin_*` | Porsche configurator renders | Porsche; personal use |
| `reference/satin`, and the exterior pictures made from it | Porsche's gloss renders with a satin film added by `tools/assets/satin.py`, and the S recoloured from Vanadium to Ice Grey | Porsche; personal use |
| Ice Grey Metallic | By eye from the [CarWhere swatch](https://www.carwhere.com/car-colors/porsche/ice-grey-metallic) (#a9aeae); Porsche shows the [Carrera S](https://www.porsche.com/international/models/911/carrera-models/911-carrera-s/) in it | Colour reference only |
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
