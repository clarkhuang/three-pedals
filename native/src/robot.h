// Plays the game from a script, for tests and pictures with nobody at the keys. One sixtieth of a second per frame, whatever the machine does.
//   drive road car easy|manual [start [alone]] ; home car ; film ; podium ; jump shot ; run seconds ; hold steer gas brake ; cam name ; easy 0|1 ; assist stability drift ; follow gas (a hand on the wheel that keeps to the bends) ; paint car n satin [build] ; pause 0|1 ; clear x y w h ; shot name ; time name ; say
#pragma once
#include "game.h"
struct Robot {
	std::vector<std::vector<std::string>> steps; std::string out = "dev/out/n/"; size_t at = 0; double left = 0; bool done = false; double follow = 0; std::vector<double> seen; std::vector<double> ms; wi::Timer clock; double waited = 0; double slow = 0, real = 0; bool active() const { return !steps.empty(); }
	void read(const std::string& script); void before(Game& g); void after(Game& g);
};
