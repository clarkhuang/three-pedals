# Status: version 1.4.1

Works: the film (one full Nürburgring lap, 8 minutes), five roads (two country roads, the Nürburgring, Laguna Seca, Sebring), three cars, ten cameras, keyboard with your own keys and four presets, touch (slide to steer) and gamepad, reverse and reset, podium with adjustable costs, photo viewer, Mac app for Apple Silicon, iPhone and iPad app (simulator only so far).

## Not verified
- Speed and smoothness beyond one short run: the signed Mac app held about 105 frames a second for 8 seconds on Old Frankfort Pike, on an M4 Pro. Other roads, the film and slower Macs were not measured.
- The Mac app after notarising. A Developer ID signed 1.4.1 started and drove on a Mac, but it has not been notarised, so a downloaded copy is still blocked on first launch until it is allowed in Privacy & Security. That build took its Electron 45.8.2 from the 1.4.0 app, not from a fresh download.
- The iOS app on a real iPhone or iPad, beyond the owner's first look at 1.4.1 (1) from TestFlight: it runs, but the owner heard no sound. They first said Silent Mode was on, then were not sure. No sound result on a phone is confirmed and the cause is not known (see Known limits). In the iPhone 18 Pro simulator (iOS 27.3) it drove all five roads and started the film with sound and no errors; on the iPad Pro 11-inch simulator only the home screen was checked. But a simulator says nothing about a phone's speed or heat. It used about 1.7 GB of memory there, which an older iPhone may not allow.
- How the engines sound to a person, the rebuilt overrun gurgle included. It was judged from spectra and pulse counts only.
- Slide-to-steer on a real iPhone. `node dev/touch.mjs` drives it with two emulated touches, upright and sideways. In the iPhone 18 Pro simulator, gas and steering together, and holding the brake to reverse, also worked in the app itself.
- The film watched from start to finish by a person. `node dev/film.mjs` plays the whole lap, all 98 shots, to the podium; the owner has watched part of it in the iPhone simulator, with sound, and liked it.

## Known limits
- The iPhone app now plays its sound as `playback`, like a music app, so Silent Mode should not mute it. In the simulator the category changed from Ambient to MediaPlayback, and sound came back by itself after leaving the app and returning. A simulator has no Silent Mode, so this is not proven on a phone, and Silent Mode may not be why 1.4.1 (1) was silent there. On a phone, starting the game may stop music from another app; in the simulator it did not. The web page in Safari is unchanged.
- The film is staged. The two quicker cars hold back to stay within about 30 metres of the T, swap places on straights, and finish in value order. Real gaps over a lap would be 11 seconds or more.
- The Nordschleife in the film has the real line, heights and named corners, but the banking of the two Karussells, the trees, fences and spectators are modelled or placed by rule. Buildings stand on their real map outlines, with made-up walls and roofs. There are no bridges. The road itself has few true hairpins; the slowest corners are shown instead.
- Reflections use their own smoothed surface directions (`tools/body/gloss.py`). Close to the edges of the windows you can still see small steps.
- Reverse is held to about 13 mph, uses first gear's ratio, and is slow up a steep grass bank. Reset is the way out there.
- Ice Grey Metallic (M7N) is matched by eye to a dealer swatch, not to a Porsche paint value. Porsche's renders of the S here are Vanadium; `tools/assets/satin.py` recolours them, and the photo viewer says so.
- The model names on the tails are about twice Porsche's size, so they can be read from the chase camera. The GT3's is silver, not Porsche's black.
- Laguna Seca and Sebring lap times are simulated with the grip that matches the Ring laps. No published lap of these exact cars was found there; the result card says so and gives a logged GT3 lap for scale.
- Sebring measures 5,866 m here against an official 3.74 miles (6,019 m). The mapped line follows the rubber visible in the aerial photo, so it was kept.
- Off the tarmac at Laguna Seca and Sebring the car follows the mapped ground. On the other three roads, where barriers sit close to the edge, it follows the road's own slope carried sideways.
- Barriers on the two circuits come from the map. Where the map has none, there is none in the game. Tyre walls, corner boards, crowds and palms are placed by rule, not surveyed.
- The front intakes are hollow, with vanes and radiators, except the GT3's two corner openings, which are flat and dark. The diffuser is still a flat picture.
- The right side of each car is a mirror of the left.
- No published Ring lap exists for this Carrera T; its time is an estimate.
- The Carrera S is not the owner's own build.
- The satin film is simulated, in the game and in the photo viewer. Its cost is not in the prices or the value scores.
- The owner suggested [this GT3 and T video](https://youtu.be/RU914eq_qmM). It is linked in the game, but no agent has been able to watch it, so nothing in the game is based on it.

## Ideas
Separate left and right photos. Rain and night. A replay camera. Ghost laps. A 3D cabin you can look around. An Intel Mac or Windows build. Ready-made prompts are in `prompts/next.md`.
