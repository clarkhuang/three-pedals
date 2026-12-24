// Driving against the other two cars: what they do about you, what happens when cars or barriers touch, and what Easy gives you for driving well.
// No engine in here, so native/tools/sim.cpp can drive whole races without a picture.
#pragma once
#include "easy.h"
#include "rail.h"
namespace tp {
enum Knock { KNOCK_CAR, KNOCK_RAIL, KNOCK_CONCRETE, KNOCK_EARTH, KNOCK_TYRES, KNOCKS }; // what was hit
// worth a word on the screen. n: which rival (Pass, Passed), how many bends in a row (Bends), tenths of a second (Slide)
enum class Said { None, Pass, Passed, Bends, Slide, Tow, Hit };
struct Rival { Rail* r = nullptr; double gap = 0, lat = 0, kr = 1, fl = .7, hitT = 0, guard = 0, d0 = 0, pass = 0, lane = 0; bool ahead = true, touching = false, front = true; };
class Race {
public:
	Car& k; const Track& tr; const Line& line; Easy& e; std::vector<Rival> rivals; // rivals in the order you meet them
	bool easy = true;
	// what the sound and the camera want to know, fresh every step. side: 1 is the car's left
	struct { double strength = 0, side = 0; Knock kind = KNOCK_CAR; } hit; struct Lean { double level = 0, slip = 0, side = 0; Knock kind = KNOCK_CAR; } rub, wall;
	Said said = Said::None; int n = 0, saidN = 0; // saidN goes up by one with each
	int bends = 0, best = 0, touches = 0; double tow = 0;
	Race(Car& car, const Line& line, Easy& easy); void add(Rail& r, double gap, double pass);
	void step(double dt, bool over); // after the player's own car has moved
	Knock beside(bool left) const; // what stands beside the road here
	bool closest(Ahead& a) const; // the car Easy has to mind
private:
	double wallT = 0, wide = 0, slideT = 0, slideOff = 0, quiet = 0, t = 0; bool bend = false, spoilt = false; double bendOut = 0;
	void chase(Rival& a, int i, double dt); void cruise(Rival& a, int i, double dt); void touch(Rival& a, double dt); void credit(double dt, bool over); void say(Said s, int n, double hush); void lose(double q) { e.flow = clamp(e.flow - q, 0, 1); }
};
}
