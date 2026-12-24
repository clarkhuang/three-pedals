# Add a track

Laguna Seca, Sebring, VIR and Road America were made this way. Big Sur, an open road by the sea, is at the end. Raw downloads go in a work folder outside the repo; pass it as the first argument.

1. **Road.** Add the circuit's OpenStreetMap ways, turn names and width to `tools/assets/roads/circuit.py`, then run `python3 -I tools/assets/roads/circuit.py <work> assets/geo <id>`. It joins the ways, reads lidar heights and writes the centreline, walls, bridges and single trees.
2. **Aerial photo.** `python3 -I naip.py <work> <id> 0.5` in `tools/assets/ground/` (metres per pixel).
3. **Ground.** `python3 -I circuit.py <work> <id>` in the same folder. It writes `mask_*`, `ortho_*` and `buildings_*`, and adds the surface colour (`tone`) to the geo file, so run it after step 1.
4. **Look.** Add the id to `js/looks.js` (kerbs, tarmac, grass, run-off grip), to `SCENES` in `js/world.js`, to `MIX` in `js/flora.js`, and to the lists of roads in `native/src/pack.cpp`, `native/src/forest.cpp` and `native/tools`.
5. **Check.** `bash native/export.sh <id>` and `bash native/bake.sh`, then `bash native/sim.sh laps <id>` for lap times, `easy <id>` for Easy mode, `race <id>` for the rivals, and `bash native/sheet.sh <name> "drive <id> t easy 100; follow 1; run 6; shot a"` for a picture 100 metres along.

**An open road by the sea.** `tools/assets/roads/coast.py <work> assets/geo` and `tools/assets/ground/coast.py <work>` made Big Sur: the road from OpenStreetMap, heights from lidar, `spans` where a bridge carries it, and `sea` for the water level. `js/coast.js` draws the water and the arches from those.

The ground scripts need only NumPy and Pillow; `tools/assets/ground/pix.py` stands in for OpenCV when it is not installed.

Things that went wrong: the start line in map data can be hundreds of metres out, so read it off the painted line in the photo. map servers stretch a picture if the box and the pixels have different proportions, which ruins gradients. A big flat roof's shadow looks like trees. The ground must be cut under the road in steps smaller than the terrain grid.
