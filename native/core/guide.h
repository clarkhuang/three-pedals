// 1.x's guide.js without three.js: the painted line in Easy mode, dashes along the racing line: pale to strong green for how hard the car gathers speed there, amber to red for how hard it brakes, white where it holds.
#pragma once
#include "track.h"
#include <cstdint>
namespace tp {
struct Rgba { double r = 0, g = 0, b = 0, a = 0; };
class Guide {
public:
	std::vector<float> pos; // xyz, two vertices (right then left edge) every 2 m
	std::vector<float> ex;  // per vertex: s, and how hard the line brakes there, 0..1, or below 0 how hard it gathers speed
	std::vector<uint32_t> idx; // triangles
	double uS = 0, uL = 1e9, uF = 0; // where the car is, the lap length (1e9 on an open road), flow
	// line: Easy::line. profT: the Carrera T's speed profile (the game colours every car's line by it)
	Guide(const Track& t, const Line& line, const Line& profT);
	void update(double s, double flow) { uS = s; uF = flow; }
	// the fragment shader at a point of the line with these ex values. a == 0: nothing drawn
	Rgba colour(double s, double e) const;
};
}
