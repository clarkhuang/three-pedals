# Decisions

1. **Plain modules, no build step.** The same files run as a web page, a Claude artifact and inside the Mac app.
2. **Value ranks the podium, not pace.** The owner asked for first place by best return on driving experience. The GT3 is quicker, and the game says so.
3. **The Carrera T's Ring lap is simulated**, because no published lap was found for this T. Grip is set so the S and GT3 match their sport auto laps, and the T uses the same grip. Cross-check: a T and a manual GT3 lapped on the same day elsewhere were 8% apart; the simulation says 9%.
4. **Sound is synthesised**, so revs, load and shifts are continuous and no one's recording is shipped.
5. **Cockpits are Porsche's pictures with live gauges on top.** They look better than a modelled cabin, at the cost of looking around.
6. **Bodies are measured from photos.** The first bodies were drawn by hand and looked it. A ready-made mesh was not available under terms we could use.
7. **One surface per car plus a paint, glass and lens map**, instead of separate panels. It is light (about 600 KB per car) and paint stays recolourable. The cost: doors and lids cannot open, and deep intakes are painted on rather than hollow.
8. **Electron for the Mac app.** Same engine as Chrome, works offline, builds from Linux. The cost is a 145 MB download.
9. **Body files are JSON with base64**, not `.bin`, because the artifact host does not serve `.bin` files to people on a public link.
10. **Two circuits from survey data, not by eye.** Laguna Seca and Sebring use the mapped centreline, lidar heights and aerial photos, so the Corkscrew's drop is the real one.
11. **Reflections get their own surface directions.** A mirror finish shows waves a few millimetres high. Smoothing the shape that hard moved the roof, so the shape stays as measured and only the directions used for light are smoothed.
12. **Wheels are generated from polar measurements** of Porsche's wheel close-ups, with fillets and bevels, in place of separate bars. 19,000 to 27,000 triangles each.
13. **A key does one job.** Giving a key to a new action takes it from the old one and says so. Escape always opens the menu and cannot be reassigned.
14. **Satin film is a layer, not a paint.** `film` in `js/specs.js` and the Satin film switch put a scattering clear coat over any paint (`FILM` in `js/carbody.js`). It covers body paint only; lamps, glass, trim and wheels keep their finish, as real film would. The GT3 stays gloss because the owner asked for film on the T and S.
15. **The latest choice of road wins.** Loading takes seconds, and the player can press Escape or pick another road meanwhile. `setWorld` in `js/main.js` drops a road that has been overtaken, instead of locking the menus while it loads. `node dev/flow.mjs` checks it.
16. **Developer ID signing through the packager, with one right.** `codesign --deep` gives every part the same options and is not meant for release signing, so `mac/pack.mjs` signs each part from the inside out. The app may use JIT, which Electron needs, and not the camera, microphone or location rights the signing library adds by default.
17. **iOS is a thin wrapper around the same game.** `ios/` holds two short Swift files that show the shared page in a web view, served over the same `app://game/` address as the Mac app. A native rewrite would mean two games to keep in step.
18. **The sky light is stored as half floats.** iPhones cannot smooth 32-bit float textures, so everything in shade turned black there, in the app and on the web page alike. `js/world.js` converts it for every platform.
19. **One picture for both app icons.** `icons/make.py` scales the owner's artwork straight to each size. The Mac icon file leaves out the 512-pixel copy, because with it the file is over 1 MB; macOS halves the 1024 one instead.
20. **The iPhone app plays sound like a music app.** `ios/App/App.swift` asks for `playback`, at the owner's request, so Silent Mode does not mute the engines. Only the iPhone wrapper asks; the shared game does not.
21. **The film is one Nürburgring lap, cut by place and not by time.** Each shot in `LAP` (`js/film.js`) starts when the T reaches a point on the track, so a cut stays with its corner on a slow or fast machine. The other two cars follow gaps set in `GAPS`. The first film, over three roads, is still there as `api.film('tour')`, but has no button.
