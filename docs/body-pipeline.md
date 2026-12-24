# How the car bodies are made

Each body is one smooth surface fitted to Porsche's own studio renders, then coloured from the same renders. Everything is in `tools/body/`. Run it from that folder.

## The idea
Porsche's configurator shows every car from the same fixed studio cameras. Shoot each car in white and in jet black and subtract: what is left is the paint's shading alone, with no reflections. That gives a clean paint mask and a measure of which way the surface faces.

Files are `reference/studio/<car>_<paint>_<view>.jpg`. `van` is the car's own build colour. View codes: `sd` side, `fr` front, `fl` front left, `rl` rear left, `hr` high rear left, `rr` rear.

## Steps
| Step | Command | Makes |
|---|---|---|
| 0. Restore finished fits | `python3 unpack.py` | `fit_*.pt`, `base_*.json` |
| 1. Camera positions, from landmarks clicked in all views | `python3 ba.py` | `cams.npz` (checked in; median error 0.8 px) |
| 2. Paint mask, shading, outline | `python3 prep.py t` | `prep_t.npz` |
| 3. Fit the surface (about 2½ min per car on a CPU) | `python3 fit.py t new par` | `fit_t.pt` |
| 4. Take out ripples | `python3 fair.py t` | updates `fit_t.pt`, keeps the raw fit inside it |
| 5. Project the photos onto the surface | `python3 bake.py t` | `bk_t.npz` |
| 6. Sort paint, glass, lamps and trim; write game files | `python3 export.py t` | `assets/body_t.json`, `assets/skin_t_r.webp`, `sheets/skin_t_{a,m}.webp` |
| 7. Redraw gaps, glass and lamp edges as smooth lines (5 seconds, numpy and Pillow only) | `python3 redraw.py t` | `assets/skin_t_{a,m,l}.webp` |
| 8. Look | `bash compare.sh t A fl rl` | `compare_tA.jpg` |

Step 6 also runs `gloss.py`, which makes the smooth directions that paint and glass reflect with. To redo only those: `python3 gloss.py t`.

`paths.py` holds the lines `redraw.py` follows, in texels of the 1408 x 3072 sheets, per car. The `l` sheet stores distances: red to the nearest gap (0 to 20 mm), green into the window glass and blue into a headlamp (both ±24 mm, 128 at the edge). `python3 cam.py compare s fl rl` puts Porsche's photo beside the game from the same camera without torch.

The Carrera T has the SportDesign Package, so its body is the S's, panel for panel, with more of it painted. It is not fitted from scratch: `python3 fit.py t s par` starts from the S and lets only the skirts and lower corners move, and `python3 blend.py` (in place of step 4) smooths them back into the S's surface. Its painted lower edges are parts, see below. The T without the package is in the history at `8fd3feb`.

To change only colours or masks, run 0, 2, 5, 6. To keep a new fit in the repo, run `python3 pack.py`.

Needs `torch numpy scipy opencv-python-headless scikit-image numba trimesh embreex`.

## What the fit balances
Outline in each view, agreement of the paint mask between views, shading under fitted studio light with ray-traced shadowing, landmark positions, and smoothness. Weights are at the top of the loss in `fit.py`. Mirrors and the GT3 wing hide parts of the body, so boxes named `OCC` leave those pixels out.

## Things learned the hard way
- Ground shadow joins the outline. `prep.py` cuts outlines off near the ground; `fair.py` holds the unseen middle of the diffuser in place.
- Dark curved areas look like outliers to a robust light solver, which then goes flat. The solve is balanced by surface direction.
- Smoothing doors, roof and glass too hard moved the roof by 100 mm. Keep `fair.py`'s 95th percentile near 10 mm.
- The driver's side is mirrored to make the other side. The tail lettering and the crest are separate straight-on tiles so they are not mirrored.
- Under the paint, the colour sheet carries fine shading (128 means none). That is where creases and shut lines come from.

## Parts that are not in the surface
Wheels: `bash wheels.sh` puts each of Porsche's wheel close-ups, flattened to straight-on, above the game's wheel. Spoke paths in `js/wheelcast.js` are radius, degrees and width from those pictures.

`js/carparts.js` and `js/cardetail.js`. Their coordinates were read from the renders with `unp.py`, which turns a pixel into metres on a chosen plane.

The SportDesign Package's thin painted blades (`sportDesign` in `js/carparts.js`: round each front corner, along each skirt, round each rear corner) are swept shapes. Their lines were found by matching the same point in two or more photos, which agree to about 3 pixels. How far the skirt stands out from the door is judged from its highlight. `kSport` in `js/carskin.js` stops the skin where they begin, and `sport: true` in `js/specs.js` turns both on.

## Adding a car
Capture it with `tools/capture/studio.cjs` in its own colour, white and black. Give it an id, start with `python3 fit.py <id> t`, add it to `CARS` and `ORDER` in `js/specs.js`, then add its wheel in `js/wheels.js` and its scores in `js/roi.js`.

## New colour or film on a build
Set `paint` and `film` in `js/specs.js`; the paints are `PAINTS` in `js/carbody.js`, in the order of the enum in `native/app/bridge.h`. For the pictures: save Porsche's renders to `reference/configurator/`, then in `tools/assets/` run `python3 photos.py t` and `python3 cut.py t`. For film, run `python3 satin.py t` first: it writes `reference/satin/`, which the other two prefer. Delete that car's files there to go back to gloss.
