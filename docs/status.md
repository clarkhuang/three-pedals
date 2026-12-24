# Status: version 2.0.0, first cut

Native Mac and iPhone apps on Wicked Engine (`docs/native-engine.md`). All seven roads, three cars, Easy and Manual, the film and the podium run on the Mac.

Not verified in 2.0:
- **The round of 24 December 2026, by a person.** Power Drift on by default, rivals that race, contact sounds, the wider line, and new trees, ground and light are judged from a simulated player, sound levels and pictures. Nobody has played it or heard the hits. It is Mac build 11, which drove all seven roads by itself on an M4 Pro. The iPhone code compiles, but no iPhone build has been made from it.
- **A graphics hang, seen once.** With two copies of the game running at once on the M4 Pro, the chip reported a hang and recovered. One copy alone, over all seven roads and in five more runs, never did. The cause is not known.
- **2.0.0 (1) to (3) closed at the first touch while driving.** Found on 23 December 2026 in the iPhone 17 simulator. The touch view called its own `move`, but UIKit has a `move(_:)` too, Swift picked that one, and iOS stopped the app. Fixed in build 4. Gas, brake and steering together then worked on simulated iPhone 17, 16, 15, 17e, 18 Pro and Duo (closed), and an iPad. The Duo’s home screen and pause menu keep clear of its camera and clock, closed, half open and open: seen on the simulator, held one way round only. That is in iPhone build 5 and Mac build 10. Confirmed by the owner on their own iPhone with build 5, 23 December 2026: it no longer crashes. No Mac run could show it, because a Mac has its own touch code: use `bash native/app/build-ui.sh --phone`.
- **Speed, heat and memory on a real iPhone.** The owner started 2.0.0 (1) on theirs from TestFlight on 23 December 2026: about two minutes to load, then it crashed while driving. Build 2 is the answer to the likely cause, memory (below). It has not run on a phone yet. It writes a log the owner can open in the Files app, On My iPhone, Three Pedals: `log.txt` for this run and `log-before.txt` for the one before. The crash turned out to be the touch fault above, not memory.
- **A freeze in the iPhone code.** Run here as a Mac app, it stopped for good right after a second road loaded, waiting for the graphics chip. Every one of those runs had a locked screen. With the screen unlocked it did not come back: six roads in one run, then 40 seconds of film. A screen image that never arrives would explain it, but that is not proven.
- **Memory on an iPhone.** The iPhone code used 3.0 to 4.4 GB when run on a Mac. It began with ray tracing data that was never given back, kept a second copy of every model, and kept its loading buffers. Without them it peaks at 2.3 GB over five roads. iOS closes an app that uses too much and leaves no crash report, and App Store Connect has none for 2.0.0 (1), so this fits the crash but does not prove it. The app does not ask for Apple's larger memory allowance. (Written before the touch fault was found, which explains the crash without memory.) At the pixels of a real phone it peaks at 2.4 to 2.5 GB, or 2.8 GB on an iPhone 14 or 15.
- **Slower than a race car in the Karussell.** The simulated GT3 takes it at about 80 km/h; a published figure for a GT3 R is about 95.
- **Sound by ear.** Its numbers matched 1.x; the owner has played with it but has not judged it.
- The window as a person sees it. It was built with the screen locked: pictures and menus were saved from inside the app and looked at.
- **Drifting by a person.** Power Drift was driven round all seven roads by a simulated player on two keys (`npm run easy`), and Sport and Off on a flat pad (`npm run drift`). How it feels, and how easy Off is to catch by hand, is for the owner to judge. The simulated player still leaves the road for 4 to 10 seconds on a Nurburgring or Dragon lap, as it does without Power Drift.
- A controller, resizing the window, and finishing a full lap.
- Other Macs in numbers. The owner says build 5 runs "pretty well" on their M1 MacBook Pro, and build 4 drove Big Sur there unattended for five minutes. Speed was measured on an M4 Pro only; about 50 pictures a second on an M1 is an estimate. On 23 December 2026 the owner found it "still very choppy and not self correcting" on the M1. Up to build 7 Automatic could not go below the step an M1 starts on. It now can, from build 8. Tried on an M4 Pro told to act like an M1, not on an M1. The Karussell is the slowest place found: about 3 ms a picture more than the open roads, mostly solid trees and cars, and the lightest step takes about a fifth off it.

Known limits in 2.0: the Mac app is about 1 GB unpacked (a 298 MB zip), needs up to 3.9 GB of memory while a road loads, and is not notarised. Big Sur's cliffs have real bushes now, but the rock between them still looks painted from close by. Bushes on its banks are placed by rule. Tree line colours are judged by eye, and the mirror glass is grainy. The fully optioned cars show their paint, stripes, wheels, brakes, tailpipes and carbon; their glass roof, seats, steering wheel and clocks are listed but not modelled.

# Version 1.5.0

The last web version. Its code and tests are in the history at commit `50a6d35`; the commands named below are there too.

Works: the film (one full Nürburgring lap, 8 minutes), seven roads (Highway 1 at Big Sur, Tail of the Dragon, the Nürburgring, Laguna Seca, Sebring, VIR, Road America), three cars, Easy (you steer; gas and brake override) and full Manual with an optional brake-on-lift, switched while driving, a glass pull-down menu, ten cameras, keyboard with your own keys and four presets, touch (slide to steer) and gamepad, reverse and reset, podium with adjustable costs, photo viewer, Mac app for Apple Silicon, iPhone and iPad app (simulator only so far).

## Not verified
- Speed and smoothness beyond one short run: the signed Mac app held about 105 frames a second for 8 seconds on Old Frankfort Pike, a road since replaced by Big Sur, on an M4 Pro. Other roads, the film and slower Macs were not measured.
- The Mac app after notarising. A Developer ID signed 1.4.1 started and drove on a Mac, but it has not been notarised, so a downloaded copy is still blocked on first launch until it is allowed in Privacy & Security. That build took its Electron 45.8.2 from the 1.4.0 app, not from a fresh download.
- The iOS app on a real iPhone or iPad, beyond the owner's first look at 1.4.1 (1) from TestFlight: it runs, but the owner heard no sound. They first said Silent Mode was on, then were not sure. No sound result on a phone is confirmed and the cause is not known (see Known limits). In the iPhone 18 Pro simulator (iOS 27.3) it drove all five roads and started the film with sound and no errors; on the iPad Pro 11-inch simulator only the home screen was checked. But a simulator says nothing about a phone's speed or heat. It used about 1.7 GB of memory there, which an older iPhone may not allow.
- How the engines sound to a person, the rebuilt overrun gurgle included. It was judged from spectra and pulse counts only.
- Slide-to-steer on a real iPhone. `node dev/touch.mjs` drives it with two emulated touches, upright and sideways. In the iPhone 18 Pro simulator, gas and steering together, and holding the brake to reverse, also worked in the app itself.
- The film watched from start to finish by a person. `node dev/film.mjs` plays the whole lap, all 98 shots, to the podium; the owner has watched part of it in the iPhone simulator, with sound, and liked it.

- Easy mode by a person. It was tuned with a simulated player who presses left and right a little late (`npm run easy`), and with emulated touches. Whether it is fun is yours to judge.

- The sharper picture on a real phone. The game now aims for up to 1.75 pixels per point there instead of 1, and lowers that by itself when frames run slow. Frame times were measured only on an M4 Pro, where the new scenery costs about 8% more on a desktop.

## Known limits
- Skid marks, tar-sealed cracks, open garage doors, rooftop units and the brush on Big Sur's cliffs are made up, placed by rule. Close up, spectators are blocky and tree trunks look painted.
- Holding the gas in Easy gains a lot on the public roads, whose normal Easy pace is relaxed, and little on the circuits, where Easy already drives near its limit. With the simulated player it was a minute quicker at Big Sur, a second or two at Sebring and Road America, and two seconds slower at VIR, from running wide.
- The iPhone app now plays its sound as `playback`, like a music app, so Silent Mode should not mute it. In the simulator the category changed from Ambient to MediaPlayback, and sound came back by itself after leaving the app and returning. A simulator has no Silent Mode, so this is not proven on a phone, and Silent Mode may not be why 1.4.1 (1) was silent there. On a phone, starting the game may stop music from another app; in the simulator it did not. The web page in Safari is unchanged.
- The film is staged. The two quicker cars hold back to stay within about 30 metres of the T, swap places on straights, and finish in value order. Real gaps over a lap would be 11 seconds or more.
- The Nordschleife in the film has the real line, heights and named corners, but the banking of the two Karussells, the trees, fences and spectators are modelled or placed by rule. Buildings stand on their real map outlines, with made-up walls and roofs. There are no bridges. The road itself has few true hairpins; the slowest corners are shown instead.
- Reflections use their own smoothed surface directions (`tools/body/gloss.py`). Close to the edges of the windows you can still see small steps.
- Reverse is held to about 13 mph, uses first gear's ratio, and is slow up a steep grass bank. Reset is the way out there.
- Ice Grey Metallic (M7N) is matched by eye to a dealer swatch, not to a Porsche paint value. Porsche's renders of the S here are Vanadium; `tools/assets/satin.py` recolours them, and the photo viewer says so.
- The model names on the tails are about twice Porsche's size, so they can be read from the chase camera. The GT3's is silver, not Porsche's black.
- Lap times at the four American circuits are simulated with the grip that matches the Ring laps. No published lap of these exact cars was found there; the result card says so and gives a real GT3 or GT3 RS lap for scale, except at VIR, where only an unconfirmed owner's lap was found.
- Sebring measures 5,866 m here against an official 3.74 miles (6,019 m). The mapped line follows the rubber visible in the aerial photo, so it was kept.
- Off the tarmac at Laguna Seca and Sebring the car follows the mapped ground. On the open roads and the Nürburgring, where barriers sit close to the edge, it follows the road's own slope carried sideways.
- Barriers on the four American circuits come from the map. Where the map has none, there is none in the game. Tyre walls, corner boards, crowds and palms are placed by rule, not surveyed.
- In Easy mode the other two cars match your own average pace and come back to you over the lap, so finishing order there says how cleanly you steered, not which car is quicker. Best times are kept apart from manual ones.
- Road America measures 6,438 m here against an official 4.048 miles (6,515 m), 1.2% short, so its times come out a second or two quick: the simulated GT3 does 2:16.8, and a GT3 RS really did 2:13.8. VIR measures 5,262 m, 3.27 miles, as published.
- Bixby, Rocky Creek and Garrapata bridges stand in their real places. Their arches, columns and railings are shaped by eye, not from drawings. The start and finish on Highway 1 are ours.
- Off the tarmac at VIR and Road America the car follows the mapped ground, as at Laguna Seca.
- The front intakes are hollow, with vanes and radiators, except the GT3's two corner openings, which are flat and dark. The diffuser is still a flat picture.
- The right side of each car is a mirror of the left.
- No published Ring lap exists for this Carrera T; its time is an estimate.
- The Carrera S is not the owner's own build.
- The satin film is simulated, in the game and in the photo viewer. Its cost is not in the prices or the value scores.
- The owner suggested [this GT3 and T video](https://youtu.be/RU914eq_qmM). It is linked in the game, but no agent has been able to watch it, so nothing in the game is based on it.

## Ideas
Separate left and right photos. Rain and night. A replay camera. Ghost laps. A 3D cabin you can look around. An Intel Mac or Windows build. Ready-made prompts are in `prompts/next.md`, and the plan is in `docs/roadmap.md`.
