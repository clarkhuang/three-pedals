# Sound

Nothing is played back. `native/sound/flat6.h` computes each engine cycle from engine-order levels, then shapes it with a few resonances. The turbo cars add whoosh and blow-off; the GT3 has none and revs to 9,000. Assumes sport exhaust in Sport Plus, as the owner asked.

On the overrun, with the throttle shut above 2,600 rpm, single cylinders light leftover mixture in the exhaust. `run()` decides at each firing stroke whether that one goes off, in runs with gaps between, with a rare hard bang. Each pulse rings four silencer resonances (`res`) and a short delay line for the tailpipe (`pipe`). `ov` is how much is left to burn. Measured over two seconds after lifting off: 7 to 13 distinct peaks a second, against 1 or 2 before.

Levels were set from the spectrum of real clips on Freesound, which are not in this repo: [148780](https://freesound.org/s/148780/) (Carrera S on the autobahn, the main reference), [772802](https://freesound.org/s/772802/), [570258](https://freesound.org/s/570258/) (GT3 Cup idling) and [24324](https://freesound.org/s/24324/). Some are non-commercial licences.

- `tools/sound/analyse.py <folder>` measures engine orders in mono 22,050 Hz float32 `.raw` clips.
- The C++ engine gave the same numbers as the JavaScript one before that was removed.

## Hits and rubbing
`native/sound/knock.h` makes contact sounds the same way, from noise and resonances: `crash` once for a blow, `rub` for as long as something scrapes. Each has its own voice for another car, a steel rail (it rings), concrete (dry grind), tyres (a dull thump) and a soft bank. Harder and faster is louder and brighter, and the sound comes from the side that touched.

Every blow has two parts: what was hit, and the car's own body giving way (`Crunch`). It has been wrong twice. First it was one strong low tone, 75 % of it below 200 Hz: a drum. Then a thousand bright snaps a second, centred near 2,000 Hz: the owner heard paper being crumpled. Now the weight comes first, as noise with no note in it, and then a few big folds, each a push of 3 to 12 thousandths of a second into broad panel tones. It is centred near 730 Hz, with 5 % above 2,000. Scraping was moved down the same way.

## Tyres
`native/sound/tyre.h` gives each wheel its own voice, fed with how far it slips, which way, how fast the rubber drags over the road, and its load.

- **Cornering:** rough scrubbing first, then a squeal near the limit whose pitch falls as the slide grows and wanders with the road.
- **Braking:** next to nothing until the limit, then a faint, clean chirp as the anti-lock lets go and grips again. It used to grind and hiss, which the owner heard as static; the hiss while braking is now 9 to 12 dB lower outside and 4 to 7 inside.
- **Wheelspin:** a lower, harsher howl with the axle's patter under it, as at a flat-out start in first gear.
- **Rolling:** a soft, dull roar that grows with speed.

What a wheel stands on has its own voice, wheel by wheel (`Under` in the same file; `Track::under` in `native/core` says what is there):

- **Painted kerb:** a row of ridges 32 cm apart, as drawn, each slapping the tyre. So the hum follows the speed: 100 a second at 72 mph, with overtones that a phone's speaker can play, and a thump on the way up and off.
- **Grass:** a soft brush and slow, dull bumps, with no edges in it.
- **Dirt and gravel:** stones turning over and the odd knock on the floor. Before, it was ticks centred near 5,800 Hz, the other half of the paper.
- Painted strips and paved run-off sound like the road.

Kerbs are found by the rule that draws them, and the two agree on every row of all seven roads. Grass or dirt comes from the aerial map at the American circuits; the Ring and the Dragon count as grass, Big Sur as dirt.

`native/sound/knocks.cpp` writes all of these to sound files to listen to or measure, alone and over the engine; it is not in the game.

No agent has heard it. The owner's ears are the test; ask how it compares with the videos in `js/evidence.js`.
