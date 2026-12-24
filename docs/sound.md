# Sound

Nothing is played back. `native/sound/flat6.h` computes each engine cycle from engine-order levels, then shapes it with a few resonances. The turbo cars add whoosh and blow-off; the GT3 has none and revs to 9,000. Assumes sport exhaust in Sport Plus, as the owner asked.

On the overrun, with the throttle shut above 2,600 rpm, single cylinders light leftover mixture in the exhaust. `run()` decides at each firing stroke whether that one goes off, in runs with gaps between, with a rare hard bang. Each pulse rings four silencer resonances (`res`) and a short delay line for the tailpipe (`pipe`). `ov` is how much is left to burn. Measured over two seconds after lifting off: 7 to 13 distinct peaks a second, against 1 or 2 before.

Levels were set from the spectrum of real clips on Freesound, which are not in this repo: [148780](https://freesound.org/s/148780/) (Carrera S on the autobahn, the main reference), [772802](https://freesound.org/s/772802/), [570258](https://freesound.org/s/570258/) (GT3 Cup idling) and [24324](https://freesound.org/s/24324/). Some are non-commercial licences.

- `tools/sound/analyse.py <folder>` measures engine orders in mono 22,050 Hz float32 `.raw` clips.
- The C++ engine gave the same numbers as the JavaScript one before that was removed.

## Hits and rubbing
`native/sound/knock.h` makes contact sounds the same way, from noise and resonances: `crash` once for a blow, `rub` for as long as something scrapes. Each has its own voice for another car (panels and plastic), a steel rail (it rings), concrete (dry grind) and a soft bank. Harder and faster is louder and brighter, and the sound comes from the side that touched. `native/sound/knocks.cpp` writes them to sound files to listen to; it is not in the game.

No agent has heard it. The owner's ears are the test; ask how it compares with the videos in `js/evidence.js`.
