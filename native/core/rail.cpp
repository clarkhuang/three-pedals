#include "rail.h"
#pragma clang fp contract(off)
namespace tp {
using js::atan;
Profiles profiles(const Track& tr, const Line& line, const Cars& cars) {
	Profiles out; for (const CarSpec& c : cars.all) { Line l = line; l.v = F32(tr.n); out.prof[c.id] = l; }
	auto with = [](double grip) { LineOpts o; o.grip = grip; return o; };
	if (tr.id == "ring") {
		auto solve = [&](const CarSpec& c, double T) { double a = .85, b = 1.25; for (int i = 0; i < 16; i++) { const double m = (a + b) / 2; speedProfile(tr, c, out.prof[c.id], with(m)); if (out.prof[c.id].time > T) a = m; else b = m; } return (a + b) / 2; };
		double gs = 1.03, gg = 1.03; for (const CarSpec& c : cars.all) if (cars.ref.count(c.id)) { const double g = solve(c, cars.ref.at(c.id)); if (c.id == "s") gs = g; else gg = g; }
		if (const CarSpec* t = cars.get("t")) speedProfile(tr, *t, out.prof["t"], with(gs)); out.grip = gs; out.grips = { { "t", gs }, { "s", gs }, { "g", gg } };
	} else if (tr.circuit) for (const CarSpec& c : cars.all) speedProfile(tr, c, out.prof[c.id], with(cars.grip.at(c.id)));
	else for (const CarSpec& c : cars.all) { LineOpts o; if (tr.id == "drag") { o.grip = .66 * (1.18 / c.mu) * (1 + (c.mu - 1.18) * .4); o.brake = .55; o.cap = 29; o.v0 = 14; } else { o.grip = .60 * (1.18 / c.mu); o.brake = .5; o.cap = 37; o.v0 = 16; } speedProfile(tr, c, out.prof[c.id], o); }
	return out;
}
Rail::Rail(const CarSpec& car, const Track& t, const Line& l) : c(car), tr(t), line(l), downAt(t.circuit ? .80 : .60), base(t.circuit ? 1.024 : 1) {}
Rail& Rail::place(double s_, double bias_, std::optional<double> v_) {
	s = tr.wrapS(s_); bias = want = bias_; v = v_ ? *v_ : prof(line.v, s_) * pace; lap = 0; gear = 1; while (gear < 6 && rpmAt(gear, v) > c.redline * min(.86, shiftAt * .92)) gear++; rpm = max(c.idle, rpmAt(gear, v)); shiftT = 0; ax = 0; step(1e-4); roll = ay * -.0; return *this;
}
void Rail::step(double dt) {
	double vt = prof(line.v, s + v * .02) * pace * base; if (hold) vt = min(vt, *hold); const double v0 = v, u = max(v, 3), G = c.ratios[gear - 1] * c.final;
	const double pull = shiftT > 0 ? -.4 : (torqueAt(c, clamp(rpm, 1500, c.redline)) * G * c.eff / c.Rr - .6 * c.cda * u * u) / c.mass, amax = max(.4, min(pull * 1.04, c.mu * 9.81 * .75)) + (pace > 1.02 ? .6 : 0); if (dt > 1e-3) v += clamp(vt - v, -12.5 * dt, amax * dt);
	const double ds = v * dt; s += ds; const double L = tr.length; if (tr.closed) { if (s >= L) { s -= L; lap++; } } else s = min(s, L - 6);
	bias += clamp(want - bias, -2.1 * dt, 2.1 * dt) * min(1, v / 12); const double a = dt > 1e-3 ? (v - v0) / dt : 0; ax += (a - ax) * min(1, dt * 9);
	// where the driver's right foot is
	const double need = ax + .6 * c.cda * v * v / c.mass + 9.81 * tr.at(s).g * .6, ld = shiftT > 0 ? 0 : clamp(need / max(.8, pull + .6 * c.cda * u * u / c.mass), 0, 1); load += (ld - load) * min(1, dt * 14); brake = clamp(-ax / 10 - .06, 0, 1); boost += ((c.turbo ? load * clamp((rpm - 1300) / 1500, 0, 1) : load) - boost) * min(1, dt * (load > boost ? 3.4 : 8));
	if (shiftT > 0) { shiftT -= dt; rpm += (rpmAt(gear, v) - rpm) * min(1, dt * (up ? 11 : 20)); }
	else { const double r = rpmAt(gear, v), rd = gear > 1 ? rpmAt(gear - 1, v) : 1e9; rpm = max(c.idle, r); const double top = c.redline * (load > .7 ? shiftAt : min(shiftAt, .74)); if (r > top && gear < 6) sh(1); else if (gear > 1 && rd < c.redline * (brake > .15 ? downAt : load > .85 ? .60 * shiftAt : .34)) sh(-1); }
	st(dt);
}
void Rail::sh(int dd) { gear += dd; up = dd > 0; shiftT = c.shift * (dd > 0 ? 1 : .9); shiftN++; }
void Rail::st(double dt) {
	const double hw = tr.width / 2 - 1.0; auto D = [&](double q) { return clamp(prof(line.d, q) + bias, -hw, hw); }; const double dd_ = D(s); const Pt p = tr.point(s, dd_); const double hh = p.h, g = p.g, bk = (tr.cross(s, dd_ + .8, p.bank) - tr.cross(s, dd_ - .8, p.bank)) / 1.6; const double slope = (D(s + 3) - D(s - 3)) / 6; const double k = prof(line.k, s), a = k * v * v; ay += (a - ay) * min(1, dt * 7 + (dt < 1e-3 ? 1 : 0));
	d = dd_; x = p.x; y = p.y; z = p.z; const double sl = clamp(ay * .0032, -.05, .05); yaw = hh + atan(slope) + sl; pitchG = g; bankG = bk; const double want_ = atan(c.wb * k) + ay * .0016 - sl; steer += (want_ - steer) * min(1, dt * 9); rs = v < 14 ? -.1 * steer : .05 * steer;
	const double rg = c.wing ? .0030 : .0042; roll += (clamp(ay * rg, -.06, .06) - roll) * min(1, dt * 7); pitch += (clamp(-ax * (c.wing ? .0018 : .0027), -.04, .04) - pitch) * min(1, dt * 7); for (int i = 0; i < 4; i++) spin[i] += v / (i < 2 ? c.Rf : c.Rr) * dt; w = v / c.Rr; heave = 0;
}
}
