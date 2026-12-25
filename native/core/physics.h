// 1.x's physics.js (Car, Driver) and js/specs.js (the figures, loaded from cars.json).
#pragma once
#include "track.h"
namespace tp {
struct CarSpec {
	std::string id, name; bool turbo = false, wing = false;
	double mass = 0, wdf = 0, wb = 0, tf = 0, tr = 0, h = 0, final = 0, rev = 0 /* reverse gear's ratio */, lag = 0, Rf = 0, Rr = 0, mu = 0, apk = 0, gf = 0, gr = 0, cda = 0, clf = 0, clr = 0, brake = 0, stop = 0, bias = 0, shift = 0, inertia = 0, Ie = 0, eff = 0, launch = 0, lsd = 0, lockOn = 0, lockOff = 0, redline = 0, idle = 0;
	double kf = 0, kr = 0, bf = 0, br = 0, rcf = 0, rcr = 0, dive = 0, lift = 0, squat = 0, damp = 0, ix = 0, iy = 0; // how it rides on its wheels: js/specs.js
	double ratios[6] = {}; std::vector<std::pair<double, double>> torque; // [rpm, Nm] at full load
};
// cars in the order of ORDER, and rail.js's GRIP and REF by car id
struct Cars { std::vector<CarSpec> all; std::unordered_map<std::string, double> grip, ref; const CarSpec* get(const std::string& id) const; bool load(const std::string& path); };
double torqueAt(const CarSpec& car, double rpm);
// The body on its four springs, dampers and roll bars: leaning, diving and squatting, and through them how much each tyre carries. roll: + left side up. pitch: + nose down. Angles are against the road under the car
struct Stance {
	double roll = 0, pitch = 0, vroll = 0, vpitch = 0, W[4] = {};
	// z: how far the body is above where it rests, and vz how fast it moves away from the road. fx, fy: what the front and rear tyres push with, along the car and to its left. down: air pressing on each axle. gf, gl: slope of the road ahead and to the left. r: how fast the car turns. Returns what the wheels carry in all
	double step(const CarSpec& c, double h, double z, double vz, const double fx[2], const double fy[2], const double down[2], double gf, double gl, double r);
	void rest() { *this = Stance(); }
private:
	double _gf = 0, _gl = 0, wp = 0, wr = 0; bool has = false;
};
// steer: +1 is full left. raw: steer is radians at the wheels
struct Input { double throttle = 0, brake = 0, steer = 0; bool raw = false; double assist = 0.55, grip = 1; bool back = false; /* only with the automatic gearbox: into reverse as soon as the car stands, and out of it when this goes */ };
class Car {
public:
	const CarSpec& c; const Track& tr;
	double a, b, x = 0, z = 0, yaw = 0, u = 0, v = 0, r = 0, y = 0, vy = 0;
	double w[4] = {}, spin[4] = {}, load[4] = {}, slip[4] = {}, alpha[4] = {}, drive[4] = {} /* the part of slip along the wheel, + spinning up, - locking */, skid[4] = {} /* rubber over road, m/s */;
	int gear = 1, shiftTo = 1, shiftN = 0, lap = 0, hint = -1, i = 0;
	double rpm, clutch = 1, shiftT = 0, boost = 0, thr = 0, brk = 0, steer = 0, rs = 0;
	Stance body; double heave = 0 /* the body above or below where it rests, metres: the wheels stay on the road */, ax = 0, ay = 0, lim = 0, s = 0, d = 0;
	bool off = false, autoShift = true, up = false, rev = false /* in reverse gear. The pedals keep their meaning */;
	double psm = 1, slide = 0 /* the angle Power Drift asks for: Easy sets it */, air = 0, torque = 0, hit = 0, dist = 0, pitchG = 0, bankG = 0, blip = 0, tc = 1, saving = 0 /* how hard stability or traction control is working, 0..1 */, rub = 0 /* leaning on the barrier, 0..1 */, hitSide = 0 /* which side of the car touched, 1 left, -1 right */, wake = 0 /* in the hole another car makes in the air: the game sets it */;
	int struck = VERGE; // what it was: CONCRETE and the rest
	Car(const CarSpec& spec, const Track& track);
	void place(double s, double d = 0, double v = 0);
	void reset(double s, double d); // back on the road at s without losing the lap
	void stage();
	double rpmFor(int g, double v) const { return v / c.Rr * c.ratios[g - 1] * c.final * 9.549; }
	double speed() const { return js::hypot(u, v); }
	double mph() const { return speed() * 2.23694; }
	bool shift(int d); // down from first is reverse, up from reverse is first. False: the car has to stop for that, and has not
	void step(double dt, const Input& inp);
	int letting() const; // which end is letting go: 1 the front (understeer), 2 the rear (oversteer), 0 neither
	void lift(double by) { _gy += by; } // the ground under a car that was moved aside
private:
	double _gy = 0, _vg = 0, _fx[2] = {}, _fy[2] = {}, keen = 0, rf = 0, okx = 0, okz = 0; bool hasGy = false, hasRf = false, hasOk = false, drop = false;
	Near near() const;
	void collide(const Near& nd, double rel, double x0, double z0);
	void strike(double lx, double nx, double nz, double deep, int kind);
	void autobox(); void swap(bool back);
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
