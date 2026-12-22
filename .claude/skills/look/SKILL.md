---
name: look
description: Take pictures of the cars or the running game and check them by eye. Use after any change to bodies, paint, cameras, lighting, roads, menus or the film.
---
1. Pick the closest tool. All write to `dev/out/`.
   - Car alone: `node dev/shot.mjs "car.html?c=<t|s|g>" dev/out/a.png "<camera x,y,z>|<target x,y,z>|<fov>" ...` Add `&studio=1` for a plain studio.
   - Game: `node dev/game.mjs <name> 1280 720 "<script>||<frames>" ...` Scripts can use `api`, `G`, `wait(fn)`. Use `gamehq.mjs` for full detail.
     - Home: `"||6"`. Other car: `"api.show('g')||6"`.
     - Drive: `"await api.drive({car:'t',scene:'drag',rivals:true,auto:true});api.cut('chase')||60"`
     - Podium: `"api.podium();await wait(()=>api.state.active.length===3&&api.world?.id==='ring')||30"`
   - A stretch of road: `node dev/w.mjs <bigsur|drag|ring|laguna|sebring|vir|roadamerica> <name> "<metres along>|<camera offset>|<fov>"`
   - Against Porsche's photo: `bash tools/body/compare.sh <car> <name> fl rl` (run `unpack.py` and `prep.py` first).
2. Open the picture and look. Check outline, wheel arches, glass edges and lamps before colour.
3. Without a graphics card each picture takes 5 to 15 seconds. Run separate commands side by side.
