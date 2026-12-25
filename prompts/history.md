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

22. > Yes, update it

   To: should the Mac build sign with the Developer ID certificate? Then:

   > Continue toward a local build signed with the new Developer ID certificate. Preserve existing work.

   `npm run mac` now signs with it. Not notarised yet.

23. > Yes, change it

   To: should the Mac app's bundle ID become `io.github.clarkhuang.threepedals`? It was the placeholder `local.threepedals.game`. Keep it from now on: macOS treats a new ID as a different app.

24. > Please make the reused local Electron zip durable in an ignored local cache, document the repeatable offline build command, and verify that it builds and signs using that copy. Keep the new bundle ID.

   It is in `.cache/electron`; the command is in `docs/releasing.md`.

25. > where's my game? install the latest build into my Applications folder

26. > Could you build an iOS version deployed via TestFlight?

   > so that we have web, iOS, and MacOS versions up to date?

27. > Please use the same Three Pedals monorepo and shared game codebase for iOS, not a separate game or repo. Confirm the project path and how the game assets/code are shared.

   It is in `ios/`; `docs/releasing.md` says how it shares the game.

28. > Please prepare an unsigned local archive from the current monorepo game, ensuring the intended 1.4.1 build 1 and current packed files, and verify its contents. I'll handle the distribution profile.

   `bash ios/build.sh archive` makes it.

29. > Please sign a local copy of the verified 1.4.1 build 1 archive from the current monorepo with the existing eCIO distribution certificate and this profile, verify the result, and report any issues. Stop before upload or distribution

   The signed copy is in `build/ios`, which git ignores; the command is in `docs/releasing.md`.

30. > Please upload Three Pedals 1.4.1 build 1 from the verified archive to the existing eCIO App Store Connect app using Xcode's signed-in account.

   Uploaded on 22 December 2026 and processed by Apple.

31. > After the iOS upload work finishes, please also rebuild Three Pedals for macOS from the current shared monorepo and sign it with the existing eCIO Developer ID Application identity, using the local Electron cache made earlier.

32. > The user now wants a cool new Three Pedals icon, perhaps their black Carrera T looking fast on a red background.

   Drafts were made from the game's own car model; the owner then brought their own artwork, below.

33. > Use this exact artwork as the app icon for macOS and iOS in the same monorepo. Preserve the prior artwork and the verified installed-app backup; generate the required sizes cleanly without distortion.

   Became `icons/make.py`, a new Mac build and iOS 1.4.1 (2).

34. > Correction: the user says there is no sound in the app in general, not only in Film.

   On a real iPhone; whether Silent Mode was on is not certain. What was found is in `docs/status.md`.

35. > Three Pedals audio should play even in Silent Mode, like music. Please apply the tested playback behavior to the iOS app, preserving the existing work, and verify Film and driving audio, interruption/resume, and any effect on other audio in the simulator.

   In `ios/App/App.swift`.

36. > Let's use the Nürburgring as the video preview to watch, and make sure it has sound.

   > give all the different perspectives, seeing all the cars. Include aerial views.

   > make the Nürburgring video a full lap.

   > "the most killer views": from inside the cockpit, outside/third-person views of the car, how other cars look from your car, and aerial views. Include frontal views too. Show frontal views coming down stretches.

   > The user also wants the hairpin turns and other course details captured in the film. Please verify the course and shots against that goal and report any limitations.

   Became `lap()` in `js/film.js`, checked by `node dev/film.mjs`. Limits are in `docs/status.md`.

37. > is the Mac app rebuilt with new logo and zip file created for me to send to people and installed in my Applications folder on my Macbook?

38. > video and sound is looking good.

39. > Please upload the verified Three Pedals iOS 1.4.1 build 3 to App Store Connect for TestFlight using the existing eCIO account and signing setup.

   Uploaded on 22 December 2026.

40. > the exhaust back gurgle sounds aren't great, they need to be made better. Take another high resolution pass to the 3D models to make them even next level wow realistic. Let's change the Carrera S MT color to Ice Grey Metallic porsche color. Make sure they all have a Matte/Satin PPF film type color to limit reflections in the videos and game play. when showing cockpits always caption which car it is. Make the rear badges obvious to the car type 911 Carrera T, 911 Carrera S, and GT3

41. > car can get stuck, needs reverse or a "reset"... steering on the iPhone should be touchscreen versus left/right buttons

42. > In the automatic mode where you don't shift, the cars should just be in "easy" mode and drive the best on the given track or road with only steering necessary. If doing shifting, then it's fully manual controls for throttle and steering. Braking should have an automatic mode where it brakes when you let off the gas (set as option). Make this automatic mode just a fun thing to play with great track scenario. Also add VIR and Road America tracks. Replace Old Frankfort Pike with scenic CA Pacific Coast Highway driving (Big Sur area maybe).

43. > Yes. Push. And distribute also to [a tester] for next round of testing.

   A second tester was named after that. Both joined the External Testers group in TestFlight. Names left out here because this repo is public.

44. > The encryption answer is always there is no encryption on this app

   Became a setting in the iPhone project, so Apple no longer asks for each build.

45. > No workaround the locked Mac? API? Remote session?

   > Let's make sure we get that next time for programmatically handling of App Store stuff.

   Became `tools/ios/asc.mjs` and an App Store Connect API key, which uploaded 1.4.1 (5) with the Mac locked.

46. > Expire build 3

   > keep going and get api working

   1.4.1 (3) was still in Apple's queue and held up (5). `asc.mjs` gained `expire`.

47. > iOS app is good. The menu while you are playing needs better UX treatment. It needs to be out of the way (not in middle of screen) and in a glass/see-through type of interface - probalby up top or something that's obvious to swipe/click to get the menu/navigation controls

48. > alright work hard and get this all done, all new iOS, macOS, web builds of this new version. Tighten up the application / navigation UI throughout so it's easier to use - look at other driving type games if you need to ... grand theft auto as the perfection. Or Gran Turismo. Do another sharpening round of all the graphics, cars, scenary, backgrounds, to make them as high resolution and realistic to the highways or race tracks as possible. When in easy mode, do allow for acceleration and brake overrides though... easy mode should maybe be just a toggle during gameplay? Think through the best user experience so a user can just start and click play and get hang of it, but then switch into more manual/advanced controls on the fly.

49. > Let's diverge from the web version (drop it) and only focus on iOS and macOS silicon builds where you can take advantage of their processors and gpus to use more advanced graphics engine. Pick the best open source rendering engine for this type of driving game (again use gram turismo and grand theft auto as the standard) for realisticness of scenes/tracks and cars.  Next version should be a big upgrade in 3D modeling and graphics capabilities.

   Researched on 23 December 2026; the choice and plan are in `docs/native-engine.md`.

50. > Clean up some disk space. Get rid of some open source models if needed

51. > Yes we started this in [another project] by mistake so anything there related to the game can be removed. Let's start with wicked engine and Sebring

   Nothing of the game was found there.

52. > I'm sure wicked engine will be better than whatever you did natively so just run enough of a test for you to compare yourself and if it looks promising proceed with the full rewrite of both iOS and macOS apps

53. > Remember this needs to be much better looking that previous without the engine so that is the goal you need to always keep in mind.

54. > Like a real movie. Fast and the Furious style car chases. Another goal to eventually get to iteratively

   Standing goal; the order of work is at the end of `docs/native-engine.md`.

55. > download the finished first cut of new updates to my Mac desktop version (install to my Applications locally on [my other MacBook] as well as the local computer you are running on.

56. > love the hardware check to change quality

   > dynamic would be really cool

   Became `native/src/pace.*`.

57. > testing 2.0.0 on my iPhone now via TestFlight... takes a while to load, maybe something to optimize for later.

   For later; noted in `docs/status.md`.

58. > i Have iPhone 17... it's been loading like 2 minutes

    > It took about two minutes to load, but it did load. I started playing it, and then it crashed.

    Two faults: slow loading, and a crash while driving. First step: `native/bake.sh` makes the pictures ready for the graphics chip beforehand.

59. > can we keep the last v1.5 as what testers use and let ME (internal tester) test 2.0.0 better?

    Yes: 2.0.0 builds go to Internal Testers only.

60. > From my first look at the graphics, I don't know if they're any better than the previous version, so keep working on that to make it better.

61. > is the Mac desktop version on my machine to test?

62. > Mac version just crashed during load

    An M1 could not load build 3. Fixed in build 4.

63. > Let's focus on rebuilding this desktop version over and over here so we can iterate faster.

64. > Please make the rebuilt Mac app available as a ZIP for this M1 MacBook to download and test. An install in your environment alone won't put it here.

65. > The graphics aren't as good to me. Is it because of my hardware? Please check build 4's actual Mac quality and resolution settings, including whether the M1 selects a lower preset, and distinguish what you know from hypotheses. Big Sur is still running here. I thought the previous "1.5" version looked better without the 3D engine.

    Build 5: about five times the pixels on an M1.

66. > Please check first-load time and memory in build 5 too, since generating these at load time could affect the earlier slow-loading issue.

    A first launch with a short drive took 7.4 s on an M4 Pro (build 4: 7.2 s), and 3.9 GB at the peak (3.7 GB).

67. > The latest Mac build is running pretty well on my M1 machine

68. > you rewrote all cars and scenes using the 3D engine right?

    Partly. The drawing is new; the car shapes and road layouts are still the 1.x ones.

69. > https://www.porsche.com/usa/models/911/configure/ use the porsche configurator site via web browser on my chrome to create latest GT3, Carerra S MT, and Carrera T specs with all the bells and whistles to then grab images, review the 360 views, etc. to get a best representation of the car. Also look at each car full tecnical specs, gear ratios on the manual, and relevant performance features that give us the most realistic simulator. Also just get as much info on these world reknown race tracks to fill in more detail.

    Specs, tracks and three loaded builds: `docs/research/`. The 360 view is still to do.

70. > Add beside mine

    The three fully optioned cars as a second version of each, switched from the car menu.

71. > three pedals build 5 on macOS crashes sometimes after you quit it, not a big deal, probably memory cleanup issues

    Sent with a crash report. Closing the window released it twice. Fixed in build 6.

72. > Do both

    The answer to "the confirmed car and track fixes, or the freeze while driving on iPhone?"

73. > Local Mac Apple-silicon build 6 smoke test: the app reached the menu about 10 seconds after opening, including macOS verification. GT3 + Karussell in Easy loaded in about 3 seconds and ran through Steilstrecke, Karussell and Hohe Acht for about 47 seconds wall time without a crash or freeze. This is a short test, not proof the freeze is fixed. The HUD went from 0:00.19 to about 0:37.9 in roughly 47 seconds wall time; please check whether that clock should track real time. D steering, R reset, C camera cycling and Escape worked. In Manual, W accelerated from 0 to about 35 mph, E shifted 1 to 2, and S slowed to 0; I restored Easy. One C-cycled trackside view at Karussell hid the car behind guardrail, terrain and fencing for roughly 8 seconds while the HUD continued moving, making that view hard to drive with. Also, selecting Karussell (4.3 mi) showed a loading screen labeled full Nürburgring Nordschleife, 12.9 mi, though the drive began at Steilstrecke and reached Karussell. Compare responded to the track-time slider and Reset; Photos opened and Next worked; Film loaded and moved briefly, and Escape returned to the menu. On the captured view the car and cockpit have recognizable detail, but trees and grass look blocky/soft in places; I did not make a direct 1.5 comparison or measure FPS. Please use these observations alongside your current work.

74. > There is slight lag on the M1 chip but I think it's just not powerful enough, this is a 6 year old macbook

75. > The Kaurosol is awesome, just like I remember it in real life when I drove Nurburgring last year in a porsche! Still very choppy and not self correcting on my M1. I'll see how it works on M4 later when I get to office and restart that machine, then we can proceed with building the iOS version to TestFlight. Anything else we can do now?

76. > i just restarted the M1 with new OS update, but not the M4 yet.

77. > alright the system has been restarted (this M4 system). Continue with what you had planned

78. > it's so much better on this M4!

79. > are you pushing this code to github regularly?

80. > Push after this build

81. > A user has asked for "drifting" support.. build this out for easy mode (enable Power Drifting) and a way for advanced mode users to naturally drift based on steering angle and gas/brake usage... only enough drifting for true high performance "at the limit" racing on these real tracks.

82. > did you give me this latest build for my iPhone on TestFlight?

83. > Make both builds

(Mac 2.0.0 build 9 and iPhone 2.0.0 (3), the first with drifting. The owner also asked to add a tester to External Testers; the name is left out here.)

84. > Push it

85. > let's give outside testers access to 2.0 now, if it has problems we can put them back on 1.5 right?

(Taken back in the next message, before anything was sent.)

86. > nevermind ... it crashed on my iPhone 17 just now

87. > Test it with iPhone 17 and 16 and 15 simulators in xCode here to see for yourself if you can reproduce... come up with base iPhone model you need for this to work

88. > it just did a hard crash.. I started playing it, and then it hard crashed (app just exited) in about 15 seconds

89. > open iPhone 15 simulator or let me approve that for you

90. > ok i approved all of these

(Simulators for the 17e, 18 Pro, Duo and iPad.)

91. > Fix it

(The Settings button on the iPhone Duo, partly under the camera and clock.)

92. > push the full next build to iOS Testflight and to my local Applications

93. > Once I verify it on my own iOS device I'll give further instructions to release 2.0 to external testers

94. > push it to github

95. > the game is good.. iOS not crashing anymore. Send 2.0 to external testers now. you installed to my applications folder here?

96. > ok that is fine, just keep a check couple times a day on this until it's out there.

(Apple's review of 2.0.0 (5) for outside testers.)

97. > send build 10 to my M1

98. > Make power drift mode default on (unless a user pref has turned it off). Go through another round of updates to continue to refine the driving/playing experience for auto mode to keep it fun but challenging. Make crashing into obstacles or other cars a little more "bad" start with sounds (like if rubbing against another car it should sound like that). But don't worry about making the car look damaged yet (but put that in the repo roadmap). Continue to work to make the scenary, backgrounds, and tracks more realistic. I really like the driving lines that show the best path and cooor coding of acceleration (soft to hard) and braking (soft to hard).

99. > Why do you have JavaScript stuff still? Is it needed? We don't build a web version of this app anymore.

100. > If it's not used by the iOS or macOS apps and part of a web version it can be removed

101. > also I want my default Porsche 911 T to be Vanadium Grey Metallic color, turn off Satin film defaults on the color, and make the Carrera S MT default jet black metallic. Use the same color pallet found on porsche configurator website as our color choices (use Shades and Dreams colors)

102. > the new follow lines are fire.. love them. the car hitting car sound could use more work, it's like hitting a drum vs another aluminum car. And I was able to just go through one barrier on Laguna seca but generally I'm contained by most barriers, so take a look at those physics around hitting barriers and obstacles. Lastly, let's improve the tire sounds during braking, drifting, corning, acceleration to be as realistic as possible, like a max full throttle 1st gear start might create a bit of tire spin (and sounds to go with it).

103. > https://porsche-code.com/PVF34RL1 use this with new sports fascia to rebuild my exact Carrera T for the game.

104. > I want you to take a pass at car lean under braking, acceleration, and corning (with braking and accerlation) physics. Considering rear wheel drive on Porsches and how power is put to wheels under speed and load. What I want to get to is near true physics of driving these vehicles.

105. > Basic driving and racing car dynamics basically. Oversteer and understeer and spin out possibility under advanced manual but recoverable automatic on easy mode but show the tendencies. Auto mode you basically pretend DSC is enabled while advanced DSC is basically off and it's full physics of that car/weight/track.

106. > Then redo the film video with these new car and track dynamics.

107. > Push that iOS build all the way up for testing and use macOS local to test in general. Use iPhone simulator when appropriate.

108. > well we need to back down on the requirements then - I'll test later how the macOS version runs on my M1

109. > the "paper crumble" sound when the cars hit the edges or bumpers needs to get improved. Driving onto rumble strip edges is a very useful racing technique but the sound is like hitting a rumble strip, so it needs to sound like that on making contact with the red/white rumble strips but if just hitting grass that should sound different (or dirt). There is also this static type sound on the braking which seems unnecessary.

110. > My Carrera T looks really good by the way. Let's make the GT3 the Ice Grey as default, and the Carrera S MT a metallic blue color so the default car colors are more pronounced, especially for the video film.

111. > Forgot how to go reverse. For the next build we need reverse gear in advanced mode and come up with a good reverse for easy mode.

    > but let's finish this build up, the MacOS version plays well

112. > did you do all the rumble strip and grass/dirt sound differences?

    > this should go out to internal and external testers for iOS?

    > assuming your local iOS tests pass here and it doesn't outright crash, just send it out

113. > Forgot how to go reverse. For the next build we need reverse gear in advanced mode and come up with a good reverse for easy mode.

    > Build 6 is good. Start reverse and any other improvements to stability and playability you can think of.

114. > Push it
    > stay the course, keep going

    > keep things moving and improvement... focus on stability and playability
