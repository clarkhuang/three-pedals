# Roadmap

What the owner wants next, and what earlier rounds left open. Nothing here has a date.

## Crashes you can see
Begun and set aside on 25 December 2026, when the owner asked for stability and playability first. Dents and scrapes are on the local branch `visible-damage`: the first picture after a blow is right, the following ones are not.

Asked for on 24 December 2026: hits should feel "a little more bad", sounds first. The sounds, the shake and the lost speed are in. The car still looks new afterwards. Next, in order:

1. **Scrapes and scuffs** where the car touched something, in the colour of what it touched.
2. **Dents**: bumpers, wings and doors that push in with the strength of the blow, and a wing mirror that folds or goes.
3. **Broken lamps and cracked glass**, a loose bumper, a bent wheel that pulls to one side.
4. **Sparks, dust and bits of plastic** on the road, tyre marks, and dented rails.
5. A choice of how much of it changes how the car drives, and a repair on Reset.

The game already knows where, how hard and against what each contact was (`Hit` in `native/core/race.h`), so the picture can use the same events as the sound.

## A real film
The standing goal: "Like a real movie. Fast and the Furious style car chases." Cameras that chase, shake and duck behind traffic; cars that block, dive and swap paint; traffic and near misses on the public roads; smoke and debris; then staged chases with a beginning and an end.

## Scenery
- Close-up trees with real leaf shapes, and spectators who move.
- Big Sur's cliffs as rock with depth, not paint.
- The Nurburgring's bridges, VIR's kerbs, Road America's true width.
- Dusk, rain and wet roads.

## Playing
- Tune Easy by what real people do. Until now a simulated player has judged it.
- A replay camera, and perhaps a ghost car beside the gap to your best.
- A cabin you can look around.

## Reaching people
- A download page for the Mac app, and notarising so that it opens without a warning.
- Smoother on an M1.
