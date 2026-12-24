# Sound

Nothing is played back. `native/sound/flat6.h` computes each engine cycle from engine-order levels, then shapes it with a few resonances. The turbo cars add whoosh and blow-off; the GT3 has none and revs to 9,000. Assumes sport exhaust in Sport Plus, as the owner asked.

On the overrun, with the throttle shut above 2,600 rpm, single cylinders light leftover mixture in the exhaust. `run()` decides at each firing stroke whether that one goes off, in runs with gaps between, with a rare hard bang. Each pulse rings four silencer resonances (`res`) and a short delay line for the tailpipe (`pipe`). `ov` is how much is left to burn. Measured over two seconds after lifting off: 7 to 13 distinct peaks a second, against 1 or 2 before.

Levels were set from the spectrum of real clips on Freesound, which are not in this repo: [148780](https://freesound.org/s/148780/) (Carrera S on the autobahn, the main reference), [772802](https://freesound.org/s/772802/), [570258](https://freesound.org/s/570258/) (GT3 Cup idling) and [24324](https://freesound.org/s/24324/). Some are non-commercial licences.

- `tools/sound/analyse.py <folder>` measures engine orders in mono 22,050 Hz float32 `.raw` clips.
- The C++ engine gave the same numbers as the JavaScript one before that was removed.

## Hits and rubbing
`native/sound/knock.h` makes contact sounds the same way, from noise and resonances: `crash` once for a blow, `rub` for as long as something scrapes. Each has its own voice for another car, a steel rail (it rings), concrete (dry grind), tyres (a dull thump) and a soft bank. Harder and faster is louder and brighter, and the sound comes from the side that touched.

Every blow has two parts: what was hit, and the car's own body giving way (`Crunch`). That is 36 weak panel tones spread unevenly from about 300 Hz up, each gone in a fraction of a second, with creases that snap at random, a clack of plastic, tearing, and trim landing after. Another car is only this second part. The first version was one strong low tone: 75 % of its energy lay below 200 Hz, and it sounded like a drum. Now 2 % does.

## Tyres
`native/sound/tyre.h` gives each wheel its own voice, fed with how far it slips, which way, how fast the rubber drags over the road, and its load.

- **Cornering:** rough scrubbing first, then a squeal near the limit whose pitch falls as the slide grows and wanders with the road.
- **Braking on the limit:** chirps, 10 to 15 a second, as the anti-lock lets go and grips again.
- **Wheelspin:** a lower, harsher howl with the axle's patter under it, as at a flat-out start in first gear.
- **Off the road:** stones and grit instead of squeal. **Rolling:** a soft roar that grows with speed.

`native/sound/knocks.cpp` writes all of these to sound files to listen to or measure, alone and over the engine; it is not in the game.

No agent has heard it. The owner's ears are the test; ask how it compares with the videos in `js/evidence.js`.
