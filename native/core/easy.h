// 1.x's easy.js: who works the pedals.
#pragma once
#include "physics.h"
namespace tp {
// the closest car ahead or beside: how far on it is, how far to the side, how fast, and where it is across the road
struct Ahead { double gap = 0, lat = 0, v = 0, d = 0; };
class Easy {
public:
	Car& k; const Track& tr; Line line, push; double flow = .5, clean = 0, t = 0, stuck = 0, hot = 0, tow = 0; bool drift = false; int way = 0; // way: 0 forwards, 1 backing up for as long as the brake is held, 2 backing itself out. drift: Power Drift is on. tow: in the slipstream of the car ahead (race.h)
	// line: the road's own racing line. prof: this car's speed profile on this road (rail.h)
	Easy(Car& car, const Line& line, const Line& prof);
	// inp: what the player gave. Returns pedals plus the player's steering with a light hand on it
	Input drive(double dt, const Input& inp, const Ahead* near = nullptr);
private:
	double held = 0, still = 0, nose = 0 /* seconds with it against something */, gone = 0, on = 0, mess = 0, mend = 0; int tries = 0; bool reverse(double dt, const Input& inp, double rel, Input& o);
};
// Manual with brake-on-lift. prof is the car's own limit on this road
Input lift(const Car& k, const Input& inp, const Line& prof);
}
