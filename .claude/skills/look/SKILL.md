---
name: look
description: Take pictures of the cars or the running game and check them by eye. Use after any change to bodies, paint, cameras, lighting, roads, menus or the film.
---
1. Pick the closest tool. All write to `dev/out/`.
   - Car alone: `node dev/shot.mjs "car.html?c=<t|s|g>" dev/out/a.png "<camera x,y,z>|<target x,y,z>|<fov>" ...` Add `&studio=1` for a plain studio.
   - The game: `bash native/sheet.sh <name> "<commands>"` puts every `shot` on one sheet, `dev/out/n/<name>.jpg`. `bash native/ui.sh` does the same with menus and gauges.
     - Drive: `"drive drag t easy 2400; follow 1; run 6; shot a"` (road, car, easy or manual, metres along; `follow 1` steers like a person).
     - Contact: add `ram 1` to put a rival at your left side.
     - Kerbs and run-off: `put 930 5.7 20` stands the car 930 m along, 5.7 m left of the middle, at 20 m/s. `say` then tells what is under each wheel (0 road, 1 kerb, 2 grass, 3 dirt).
     - Podium: `"podium; run 3; shot a"`. All commands are in `native/src/robot.cpp`.
   - Longer than a minute: set `LIMIT=110`. Two games at once hung the graphics chip once, on 24 December 2026; one alone did not.
   - Against Porsche's photo: `bash tools/body/compare.sh <car> <name> fl rl` (run `unpack.py` and `prep.py` first).
2. Open the picture and look. Check outline, wheel arches, glass edges and lamps before colour.
3. Export and bake first if roads, trees or colours changed, or you will be looking at the old ones.
