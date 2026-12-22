# Add a track

Laguna Seca and Sebring were made this way. Raw downloads go in a work folder outside the repo; pass it as the first argument.

1. **Road.** Add the circuit's OpenStreetMap ways, turn names and width to `tools/assets/roads/circuit.py`, then run `python3 -I tools/assets/roads/circuit.py <work> assets/geo <id>`. It joins the ways, reads lidar heights and writes the centreline, walls, bridges and single trees.
2. **Aerial photo.** `python3 -I naip.py <work> <id> 0.5` in `tools/assets/ground/` (metres per pixel).
3. **Ground.** `python3 -I circuit.py <work> <id>` in the same folder. It writes `mask_*`, `ortho_*` and `buildings_*`, and adds the surface colour (`tone`) to the geo file, so run it after step 1.
4. **Look.** Add the id to `js/looks.js` (kerbs, tarmac, grass, run-off grip), to `SCENES` in `js/world.js`, to `MIX` in `js/flora.js` and to `ROADS` in `js/ui.js`.
5. **Check.** `node tools/sim/lap.mjs <id>` for lap times, `node tools/sim/validate.mjs t .95 <id>` for a driven lap, `node dev/w.mjs <id> out "100|0,1.6,-9,0,1.6,30|50"` for a picture (distance, camera and target, field of view), `node dev/fulllap.mjs <id> t` for a whole lap in the game.

Things that went wrong: map servers stretch a picture if the box and the pixels have different proportions, which ruins gradients. A big flat roof's shadow looks like trees. The ground must be cut under the road in steps smaller than the terrain grid.
