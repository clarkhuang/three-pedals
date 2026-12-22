# Sound

Nothing is played back. `js/engine-worklet.js` computes each engine cycle from engine-order levels, then shapes it with a few resonances. The turbo cars add whoosh and blow-off; the GT3 has none and revs to 9,000. Assumes sport exhaust in Sport Plus, as the owner asked.

Levels were set from the spectrum of real clips on Freesound, which are not in this repo: [148780](https://freesound.org/s/148780/) (Carrera S on the autobahn, the main reference), [772802](https://freesound.org/s/772802/), [570258](https://freesound.org/s/570258/) (GT3 Cup idling) and [24324](https://freesound.org/s/24324/). Some are non-commercial licences.

- `tools/sound/analyse.py <folder>` measures engine orders in mono 22,050 Hz float32 `.raw` clips.
- `node tools/sim/sound.mjs` renders the synth and compares it with those measurements.
- `node dev/snd.mjs` checks that the live game makes sound.

No agent has heard it. The owner's ears are the test; ask how it compares with the videos in `js/evidence.js`.
