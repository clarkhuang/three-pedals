# Status: version 1.4.0

Works: film, five roads (two country roads, the Nürburgring, Laguna Seca, Sebring), three cars, ten cameras, keyboard with your own keys and four presets, touch and gamepad, podium with adjustable costs, photo viewer, Mac app for Apple Silicon.

## Not verified
- Speed and smoothness on a real graphics card. All testing used software rendering.
- The Mac app on an actual Mac. The same packed game was driven in the Linux version of Electron. It is signed ad hoc, so macOS blocks the first launch until it is allowed in Privacy & Security.
- How the engines sound to a person.
- The film watched from start to finish by a person. A test run stepped through all 48 shots to the podium without an error, but nobody has sat through it.

## Known limits
- Reflections use their own smoothed surface directions (`tools/body/gloss.py`). Close to the edges of the windows you can still see small steps.
- Laguna Seca and Sebring lap times are simulated with the grip that matches the Ring laps. No published lap of these exact cars was found there; the result card says so and gives a logged GT3 lap for scale.
- Sebring measures 5,866 m here against an official 3.74 miles (6,019 m). The mapped line follows the rubber visible in the aerial photo, so it was kept.
- Off the tarmac at Laguna Seca and Sebring the car follows the mapped ground. On the other three roads, where barriers sit close to the edge, it follows the road's own slope carried sideways.
- Barriers on the two circuits come from the map. Where the map has none, there is none in the game. Tyre walls, corner boards, crowds and palms are placed by rule, not surveyed.
- Front intakes and the diffuser are flat pictures on the surface.
- The right side of each car is a mirror of the left.
- No published Ring lap exists for this Carrera T; its time is an estimate.
- The Carrera S is not the owner's own build.
- The satin film is simulated, in the game and in the photo viewer. Its cost is not in the prices or the value scores.
- The owner suggested [this GT3 and T video](https://youtu.be/RU914eq_qmM). It is linked in the game, but no agent has been able to watch it, so nothing in the game is based on it.

## Ideas
Hollow intakes. Separate left and right photos. Rain and night. A replay camera. Ghost laps. A 3D cabin you can look around. An Intel Mac or Windows build. Ready-made prompts are in `prompts/next.md`.
