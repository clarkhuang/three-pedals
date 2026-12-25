// Plays the game from a script, for tests and pictures with nobody at the keys. One sixtieth of a second per frame, whatever the machine does.
//   drive road car easy|manual [start [alone]] ; home car ; film ; podium ; jump shot ; run seconds ; hold steer gas brake ; cam name ; easy 0|1 ; assist stability drift ; follow gas (a hand on the wheel that keeps to the bends) ; paint car n satin [build] ; pause 0|1 ; clear x y w h ; shot name ; time name [pictures] (with --time, in real time: how long they took, and each LATE one) ; nap seconds (iPhone code: leave the app and come back) ; say ; monkey seconds seed (everything at once, loading screens included)
#pragma once
#include "game.h"
struct Robot {
	std::vector<std::vector<std::string>> steps; std::string out = "dev/out/n/"; size_t at = 0; double left = 0; bool done = false, naps = false /* native/ios/main.mm leaves the app and comes back */, fingers = false /* the screens are up: key and tap are native/mac/game.mm's to press */; double follow = 0, wheel = 0; std::vector<double> seen; std::vector<double> ms; wi::Timer clock; double waited = 0; double slow = 0, real = 0, wild = 0, next = 0, scene = 0; uint32_t seed = 1; void monkey(Game& g, const TPSnapshot& s); bool active() const { return !steps.empty(); }
	void read(const std::string& script); void before(Game& g); void after(Game& g);
};
