// js/track.js, Ground.height and bareAt from js/terrain.js, stops() from js/world.js. Same conventions: metres, radians, +z forward, +y up, +x the car's left.
// The arrays are computed by the JS (native/tools/core-data.mjs) and loaded here.
#pragma once
#include "num.h"
#include <string>
#include <vector>
#include <unordered_map>
#include <cstdint>
namespace tp {
struct CarSpec;
struct Pt { double x = 0, y = 0, z = 0, k = 0, bank = 0, g = 0, kv = 0, h = 0, s = 0; };
struct Near { int i = 0; double s = 0, d = 0, dist = 0; };
struct Probe { double d = 0, y = 0; int i = 0; double la = 0, al = 0; };
// something to hit, from js/solid.js: a line on the ground, half its thickness, and what it is
enum { CONCRETE, FENCE, TYRES, TREE, BUILDING, VERGE /* no map of what stands there: the edge of the verge */ };
struct Solid { float ax, az, bx, bz, r, kind; };
// what a tyre is standing on
enum Under { TARMAC, KERB, GRASS, DIRT };
struct Bowl { double s = 0, half = 0, slope = 0, side = 0, ramp = 34; };
// js/looks.js, the parts the driving reads
struct Look { bool circuit = false, real = false, hasWall = false, strip = false; /* paint behind the exit kerbs */ double wall = 4.2, grip = 0, fill = 37, homeS = 0, homePace = 0; };
class Track {
public:
	// dir holds track.json and track.bin
	bool load(const std::string& dir);
	std::string id, name; bool closed = false, circuit = false, hasSea = false; double width = 0, step = 0, length = 0, sea = 0; int n = 0; Look look;
	F32 x, z, y, h, k, bank, g, kv, sp, ap, wl[2];
	std::vector<std::pair<double, std::string>> names; std::vector<std::vector<double>> walls; std::vector<std::pair<double, double>> spans; std::vector<Bowl> bowls;
	int wrap(int i) const { return closed ? ((i % n) + n) % n : i < 0 ? 0 : i > n - 1 ? n - 1 : i; }
	double wrapS(double s) const;
	Pt at(double s) const;
	Pt point(double s, double d) const; // world point at arclength s, offset d to the LEFT (+)
	double cross(double s, double d, double bank) const;
	Near nearest(double px, double pz, int hint = -1, double far = 900) const;
	double wallAt(int i, bool left) const;
	bool mapped() const { return look.real; } // the walls stand where the map has them, not at a set distance from the road
	const std::vector<int>& around(double px, double pz) const; // the solids a car standing here can touch
	bool walled(double ax, double az, double bx, double bz) const; // does a wall or a building stand between the two?
	std::vector<Solid> solid;
	const std::string& sectionAt(double s) const;
	// terrain.js: the public elevation, and the ground cut and filled to meet the road
	double dem(double px, double pz) const;
	Probe probe(double px, double pz) const;
	double height(double px, double pz) const, dip(double s, double d) const;
	int bareAt(double px, double pz) const;
	// the real circuits: the car stands on height() past the edge, and paved run-off grips
	bool land() const { return !bare.empty(); }
	bool paved(double px, double pz) const { return bareAt(px, pz) > 110; }
	Under under(double s, double d, double px, double pz) const; std::vector<uint8_t> kerbs; // painted kerbs beside the road, by the rule js/road.js and js/circuit.js draw them: one byte every 2 m, bit 0 on the left, bit 1 on the right, bits 2 and 3 the same for the painted strip behind an exit kerb
	std::vector<float> terrain; double tx0 = 0, tz0 = 0, tcell = 0; int tnx = 0, tnz = 0;
	std::vector<uint8_t> bare; double gx0 = 0, gz0 = 0, gcell = 0; int gw = 0, gh = 0;
private:
	std::unordered_map<int32_t, std::vector<int>> hash; std::unordered_map<int64_t, std::vector<int>> near;
};
// the racing line and its speed profile
struct Line { F32 d, k, ds, v; double time = 0; };
struct LineOpts { double margin = 1.15; bool hasLane = false; double lane[2] = { 0, 0 }; double grip = 1, brake = 1, power = 0.965, cap = 200, v0 = 12; };
Line raceLine(const Track& tr, const CarSpec* car = nullptr, const LineOpts& o = {});
void speedProfile(const Track& tr, const CarSpec& car, Line& line, const LineOpts& o = {});
// the road's own line as world.js loadWorld builds it
Line worldLine(const Track& tr);
std::vector<double> stops(const Track& tr); // where the big stops are
}
