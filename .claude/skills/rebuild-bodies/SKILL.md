---
name: rebuild-bodies
description: Refit, recolour or add a car body from Porsche studio photos. Use for changes to body shape, shut lines, lamps, glass, badges, or for adding a fourth car.
---
Read `docs/body-pipeline.md`, then work in `tools/body/`.

- Colour, mask, glass, lamp or badge change: `python3 unpack.py`, `prep.py`, `bake.py`, `export.py` for that car.
- Shape change: change weights or landmarks, then `fit.py`, `fair.py`, `bake.py`, `export.py`. Run the three cars side by side, one thread each. Finish with `pack.py`.
- Mirrors, wing, tailpipes, lip: edit `js/carparts.js`. Read new coordinates with `unp.py`.

Compare with the photos from at least a front, side and rear view before calling it done. Then look at it in the game, where the light is different.
