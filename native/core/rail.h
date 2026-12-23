// js/rail.js: rivals and film cars, which follow each car's own speed profile on the real geometry.
#pragma once
#include "physics.h"
#include <map>
#include <optional>
namespace tp {
// one profile per car by id. grip: only the Nordschleife solves it, so that each car's lap matches its published time
struct Profiles { std::map<std::string, Line> prof; std::map<std::string, double> grips; double grip = 0; };
Profiles profiles(const Track& tr, const Line& line, const Cars& cars);
class Rail {
public:
	const CarSpec& c; const Track& tr; const Line& line;
	double s = 0, v = 0, bias = 0, want = 0, pace = 1, rpm = 2000, shiftT = 0, shiftAt = .985, downAt, base, load = 0, boost = 0, brake = 0;
	int gear = 2, lap = 0, shiftN = 0; bool up = false; std::optional<double> hold;
	double spin[4] = {}, roll = 0, pitch = 0, ax = 0, ay = 0, steer = 0, yawOff = 0, d = 0, x = 0, y = 0, z = 0, yaw = 0, pitchG = 0, bankG = 0, rs = 0, w = 0, heave = 0;
	// line: profiles().prof[car.id]
	Rail(const CarSpec& car, const Track& tr, const Line& line);
	double prof(const F32& a, double s) const { return along(tr, a, s); }
	double rpmAt(int g, double v) const { return v / c.Rr * c.ratios[g - 1] * c.final * 9.549; }
	Rail& place(double s, double bias = 0, std::optional<double> v = {});
	void step(double dt);
	double mph() const { return v * 2.23694; }
	double speed() const { return v; }
	bool shifting() const { return shiftT > 0; }
	double slipping() const { return std::fabs(ay) / (c.mu * 9.81); }
private:
	void sh(int d);
	void st(double dt); // visible pose
};
}
