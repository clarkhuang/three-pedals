# What the owner asked for

In order, in their own words, with what each one led to. Add new requests at the end.

1. > https://porsche-code.com/PVHL67U0 build me a game showcasing this vehicle from driver / interior perspectives to external 360s and aerial views of driving this car through country and mountain backroads simulating the actual car sounds as it shifts through its 6 gears. Note the engine, hp, horsepower and ensure it is realistic relative to 2027 Carrera S MT and 992.2 GT3. Show these other 2 cars occasionally driving side by side with their sound relative to the Carrera T. Assume sports exhaust plus mode. Also cut to it driving the Nurburgring for a track day, also with the 2 other cars relative to it. Keep moving between internal, external, and different perspectives like you would see in an action movie like Fast and Furious and scenes from grand theft auto but I want realistic looking video. I want the video to help convince me of the car to buy, with the winning car finishing first at the Nurburgring showcasing on a 3 car podium the 1st 2nd and 3rd place choice by best ROI of best driving experience. Use as much real feedback as you can with proper sounds and car handling in the public roads and track scenes. Build this like a 3D game that lets me drive any of these 3 cars through the scenes I describe.

   Came with the two build PDFs now in `reference/builds/`. Became the game, the film, the roads, the sound and the value model.

2. > Carerra S MT which you can spec out on Porsche site too.

   Specced as a Carrera S with MT Package, options chosen to match the T.

3. > Get Carrera T Nurburgring times and videos too

   No lap found for this T, so it is simulated. A previous-generation 8:33 lap is linked.

4. > Cars have to be as realistic to known specs and reputable videos and sounds from inside cockpit and from outside as possible

5. > You can find good country, mountain, and Nurburgring scenes to use. This needs to be like a grand theft auto type of quality game.

   Three real roads from map, height and aerial data.

6. > What kind of app is this? Can we create a Mac executable for this game?

   Explained the options.

7. > Yes. Mac silicon.

   Electron app for Apple Silicon.

8. > Get better photos from Porsche site using the links in the PDFs.

   Thirty 1920x1080 pictures, new cockpit for the S, corrected wheels and bumpers.

9. > Rebuild the 3D car bodies from the high resolution photo sets you have of each car. Rebuild the web and Mac desktop version of app. Create a private GitHub repo off clarkhuang personal GitHub for this code and ensure it's ai native for future enhancements and has all assets and prompts and context needed for future improvements.

   Version 1.2.0: measured bodies, both apps rebuilt, this repo.

10. > https://youtu.be/RU914eq_qmM a good video to digest to see GT3 and T together.

   Linked in the game. The page could not be read, so nothing is based on it yet.

11. > I created the private three-pedals repo, push everything https://github.com/clarkhuang/three-pedals

   Pushed. The repo turned out to be public; the owner answered:

12. > keep public it's fine

13. > The game is good... let's improve it.. allow setting the keys for steering, acceleration, brake, and shifting (with reasonable presets). Let's add more tracks... Laguna Seca and Sebring. Take another pass at 3D model improvements.

   Version 1.3.0: Controls window with four presets, two circuits from survey data, satin paint, smoother reflections, new wheels and brakes.

14. > [Jet Black Metallic (PVGSCC12)](https://porsche-code.com/PVGSCC12) i have a black version now... make the carrera S MT the grey metallic and my carrera T the black metallic - but show them both with this PPF wrap on them so they are matted out looking. The rest of my specs are the same. Give me new binary and web links.

   Sent with three mock-ups, kept in `reference/ppf/`. Version 1.4.0: both cars repainted under satin film, new pictures, a Satin film switch.

15. > then push to repo

16. > Take over and do a review of this

   Then, while the review was running:

17. > Fix bugs

   Fixed: reset could finish a run at 0:00.00 or lose the lap, roads mixed up when you changed your mind during loading, the Paused box stayed over the menu, graphics memory grew with every road, the film hung when a road failed to load, and three tests passed on a broken game. New test: `dev/flow.mjs`. Also: on the run-off at Laguna Seca and Sebring the car now follows the ground, where it used to sink into banks, and walls no longer throw it sideways.

18. > pass to Code review session

19. > can I archive this? Have Code Review session pick up and get the build done

   Said in the session that made 1.4.0. This one took over.

20. > yes on all 3 above

   To three questions: release the fixes as 1.4.1, take downshift off Left Ctrl (Ctrl+W closes a browser tab), and stop `dev/serve.mjs` handing out files from outside this folder.

21. > can you sign these in a way so MacOS doesn't stop the launch of the app?

   Needs a Developer ID certificate and notarising, from a paid Apple Developer account. The owner is checking theirs. 1.4.1 is still signed ad hoc.
