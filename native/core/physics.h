// 1.x's physics.js (Car, Driver) and js/specs.js (the figures, loaded from cars.json).
#pragma once
#include "track.h"
namespace tp {
struct CarSpec {
	std::string id, name; bool turbo = false, wing = false;
	double mass = 0, wdf = 0, wb = 0, tf = 0, tr = 0, h = 0, final = 0, lag = 0, Rf = 0, Rr = 0, mu = 0, apk = 0, rearMu = 0, bal = 0, cda = 0, clf = 0, clr = 0, brake = 0, shift = 0, inertia = 0, Ie = 0, eff = 0, launch = 0, lsd = 0, lockOn = 0, lockOff = 0, redline = 0, idle = 0;
	double ratios[6] = {}; std::vector<std::pair<double, double>> torque; // [rpm, Nm] at full load
};
// cars in the order of ORDER, and rail.js's GRIP and REF by car id
struct Cars { std::vector<CarSpec> all; std::unordered_map<std::string, double> grip, ref; const CarSpec* get(const std::string& id) const; bool load(const std::string& path); };
double torqueAt(const CarSpec& car, double rpm);
// steer: +1 is full left. raw: steer is radians at the wheels
struct Input { double throttle = 0, brake = 0, steer = 0; bool raw = false; double assist = 0.55, grip = 1; bool reverse = false; };
class Car {
public:
	const CarSpec& c; const Track& tr;
	double a, b, x = 0, z = 0, yaw = 0, u = 0, v = 0, r = 0, y = 0, vy = 0;
	double w[4] = {}, spin[4] = {}, load[4] = {}, slip[4] = {}, alpha[4] = {}, drive[4] = {} /* the part of slip along the wheel, + spinning up, - locking */, skid[4] = {} /* rubber over road, m/s */;
	int gear = 1, shiftTo = 1, shiftN = 0, lap = 0, hint = -1, i = 0;
	double rpm, clutch = 1, shiftT = 0, boost = 0, thr = 0, brk = 0, steer = 0, rs = 0;
	double roll = 0, pitch = 0, vroll = 0, vpitch = 0, ax = 0, ay = 0, lim = 0, s = 0, d = 0;
	bool off = false, autoShift = true, up = false, rev = false;
	double psm = 1, slide = 0 /* the angle Power Drift asks for: Easy sets it */, air = 0, torque = 0, hit = 0, dist = 0, pitchG = 0, bankG = 0, blip = 0, held = 0, tc = 1, rub = 0 /* leaning on the barrier, 0..1 */, hitSide = 0 /* which side of the car touched, 1 left, -1 right */, wake = 0 /* in the hole another car makes in the air: the game sets it */;
	int struck = VERGE; // what it was: CONCRETE and the rest
	Car(const CarSpec& spec, const Track& track);
	void place(double s, double d = 0, double v = 0);
	void reset(double s, double d); // back on the road at s without losing the lap
	void stage();
	double rpmFor(int g, double v) const { return v / c.Rr * c.ratios[g - 1] * c.final * 9.549; }
	double speed() const { return js::hypot(u, v); }
	double mph() const { return speed() * 2.23694; }
	void shift(int d);
	void step(double dt, const Input& inp);
	void lift(double by) { _gy += by; } // the ground under a car that was moved aside
private:
	double _gy = 0, _vg = 0, keen = 0, rf = 0, okx = 0, okz = 0; bool hasGy = false, hasRf = false, hasOk = false, drop = false;
	Near near() const;
	void collide(const Near& nd, double rel, double x0, double z0);
	void strike(double lx, double nx, double nz, double deep, int kind);
	void autobox();
	void sub(double h, const Input& inp);
};
// follows a racing line: the validation laps
class Driver {
public:
	Car& car; const Line& line; double pace, bias; Input out;
	Driver(Car& car, const Line& line, double pace = 0.97, double bias = 0);
	const Input& drive(double dt);
};
// a[] of the road's samples, between them at arclength s
double along(const Track& t, const F32& a, double s);
}
