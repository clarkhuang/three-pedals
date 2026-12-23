// check <build/native> <job> : runs one of native/tools/check-core.mjs's scenarios and prints its numbers, a line each. The scenarios there and here are the same, step for step.
#include "easy.h"
#include "guide.h"
#include "rail.h"
#include <cstdio>
#include <cstdarg>
#pragma clang fp contract(off)
using namespace tp;
namespace {
namespace js = tp::js;
std::string root; Cars cars;
void put(const char* tag, std::initializer_list<double> v) { fputs(tag, stdout); for (const double q : v) printf(" %.17g", q); putchar('\n'); }
// real: with the ground past the edge (tr.land, tr.paved) as the game has it; the tools in tools/sim run without
bool road(Track& tr, const std::string& id, bool real) { if (!tr.load(root + (id == "flat" ? "/check/flat" : "/roads/" + id))) { fprintf(stderr, "no road %s\n", id.c_str()); return false; } if (!real) tr.bare.clear(); return true; }
double frac(double v) { return v - std::floor(v); }
void probe(const Track& tr) {
	for (int i = 0; i < 3000; i++) {
		const double s = frac(i * 0.6180339887) * tr.length * 1.02 - tr.length * .01, d = (frac(i * 0.7320508) - .5) * (i % 3 ? 16 : 120);
		const Pt a = tr.at(s), p = tr.point(s, d); const Near n = tr.nearest(p.x, p.z), h = tr.nearest(p.x + 3, p.z - 2, n.i + 5);
		put("at", { a.x, a.z, a.y, a.s, a.h, a.k, a.bank, a.g, a.kv }); put("pt", { p.x, p.z, p.y, tr.cross(s, d, a.bank) });
		put("near", { (double)n.i, n.s, n.d, n.dist, (double)h.i, h.s, h.d, h.dist }); put("gnd", { tr.wallAt(n.i, d > 0), tr.height(p.x, p.z), tr.dem(p.x, p.z), (double)tr.bareAt(p.x, p.z), (double)tr.sectionAt(s).size() });
	}
	const Line w = worldLine(tr); for (int i = 0; i < tr.n; i++) put("line", { w.d[i], w.k[i], w.ds[i] });
	for (const double s : stops(tr)) put("stop", { s });
	const Profiles P = profiles(tr, w, cars);
	for (const CarSpec& c : cars.all) { const Line& l = P.prof.at(c.id); put("ptime", { l.time, P.grip }); for (int i = 0; i < tr.n; i++) put("prof", { l.v[i] }); }
	for (const CarSpec& c : cars.all) {
		Car k(c, tr); const Easy e(k, w, P.prof.at(c.id)); const Guide g(tr, e.line, P.prof.at("t"));
		for (size_t i = 0; i < g.pos.size(); i += 21) put("guide", { g.pos[i], g.pos[i + 1], g.pos[i + 2] }); for (size_t i = 0; i < g.ex.size(); i += 14) put("guidee", { g.ex[i], g.ex[i + 1] }); put("guiden", { (double)g.pos.size(), (double)g.idx.size() });
		for (int i = 0; i < tr.n; i += 7) put("eline", { e.line.d[i], e.line.v[i], e.push.v[i] });
	}
}
void frame(const Car& k) { put("tr", { k.x, k.y, k.z, k.s, k.d, k.u, k.v, k.speed(), k.yaw, k.r, k.rpm, (double)k.gear, k.boost, k.roll, k.pitch, k.pitchG, k.bankG, k.ax, k.ay, k.steer, k.dist, k.air, k.w[0], k.w[3], k.slip[2], (double)k.off, k.hit, (double)k.rev, (double)k.lap }); }
void trace(const Track& tr) {
	const Line w = worldLine(tr); const Profiles P = profiles(tr, w, cars); const double dt = 1.0 / 60;
	for (const CarSpec& c : cars.all) {
		const Line& prof = P.prof.at(c.id);
		{ // pedals, wheel, gears, reverse, off the road
			Car k(c, tr); k.place(200, 0, 20);
			for (int f = 0; f < 1200; f++) {
				const double t = f * dt; Input in;
				if (t < 3) in.throttle = 1; else if (t < 4.5) { in.brake = 1; in.steer = .3; } else if (t < 7) { in.throttle = .8; in.steer = 1; } else if (t < 9) { in.throttle = 1; in.steer = -1; in.assist = 0; }
				else if (t < 15) { in.brake = 1; in.reverse = true; in.steer = t > 13 ? .5 : 0; } else if (t < 17.5) { in.throttle = 1; in.steer = -.2; } else { in.throttle = .7; in.raw = true; in.steer = .22; }
				if (f == 540) k.psm = 0; if (f == 900) { k.psm = .35; k.autoShift = false; } if (f == 960 || f == 990) k.shift(1); if (f == 1050) k.shift(-1); if (f == 1100) { k.autoShift = true; k.psm = 1; } if (f == 1150) k.reset(k.s - 30, 1);
				k.step(f % 97 == 5 ? 0.07 : dt, in); frame(k);
			}
		}
		{ // into the wall, at speed
			Car k(c, tr); const double s = tr.length * .37; k.place(s, max(0, tr.wallAt(tr.nearest(tr.point(s, 0).x, tr.point(s, 0).z).i, true) - 6), 27); k.yaw += .7; k.psm = 0;
			for (int f = 0; f < 1200; f++) { const double t = f * dt; Input in; in.throttle = t < 8 || t > 11 ? 1 : 0; in.brake = t >= 8 && t <= 11 ? .6 : 0; in.steer = t < 3 ? 0 : t < 8 ? -.8 : t < 14 ? .9 : -.5; in.grip = t > 14 ? .8 : 1; if (f == 700) { k.place(tr.length * .71, -tr.wallAt(0, false) + 3, 30); k.yaw -= .9; } k.step(dt, in); frame(k); }
		}
		{ // Easy with a car ahead, then manual with brake-on-lift
			Car k(c, tr); k.place(400, tr.circuit ? 0 : -tr.width / 4, 18); Easy e(k, w, prof);
			for (int f = 0; f < 1200; f++) {
				const double t = f * dt; Input in; in.throttle = f % 300 < 90 ? 1 : 0; in.brake = f % 400 > 370 ? .5 : 0; in.steer = (f / 70) % 5 == 1 ? 1 : (f / 70) % 5 == 3 ? -1 : 0;
				const Ahead a{ 30 - 2.5 * t, frac(t / 7) * 3, 14 };
				if (t < 13) { const Input o = e.drive(dt, in, t < 12 ? &a : nullptr); k.step(dt, o); put("easy", { o.throttle, o.brake, o.steer, e.flow, e.clean, e.stuck, e.hot }); }
				else { Input q = in; q.throttle = f % 120 < 50 ? 1 : 0; q.assist = .55; const Input o = lift(k, q, prof); k.step(dt, o); put("lift", { o.throttle, o.brake, o.steer }); }
				frame(k);
			}
		}
		{ // Power Drift, then Manual with stability on Sport and off
			Car k(c, tr); k.place(tr.length * .2, 0, 24); Easy e(k, w, prof); e.drift = true;
			for (int f = 0; f < 2400; f++) {
				const double bend = w.k[tr.wrap((int)std::floor((k.s + k.u * .3) / tr.step + .5))]; Input in; in.throttle = f % 500 < 460 ? 1 : 0; in.steer = max(-1, min(1, bend * 90 - k.d * .05));
				if (f < 1500) { const Input o = e.drive(dt, in, nullptr); k.step(dt, o); put("drift", { o.throttle, o.brake, o.steer, k.slide }); }
				else { if (f == 1500) { k.slide = 0; k.psm = .35; } if (f == 1950) k.psm = 0; in.assist = .8; k.step(dt, in); }
				frame(k);
			}
		}
		{ // a film car told to move over, hold back and hurry
			Rail r(c, tr, prof); r.place(100, 1.5);
			for (int f = 0; f < 1200; f++) { if (f == 200) r.want = -2.4; if (f == 400) r.hold = 14; if (f == 600) { r.hold.reset(); r.pace = 1.2; r.want = 0; } if (f == 900) { r.pace = .8; r.shiftAt = .5; } r.step(dt); put("rail", { r.x, r.y, r.z, r.s, r.d, r.v, r.yaw, r.rpm, (double)r.gear, r.load, r.boost, r.brake, r.roll, r.pitch, r.steer, r.ax, r.ay, r.rs, r.spin[0] }); }
		}
	}
}
void straight(const Track& tr) {
	for (const CarSpec& sp : cars.all) {
		Car c(sp, tr); c.place(10, 0, 0); c.stage(); double t = 0, s60 = 0, q = 0, vq = 0; const double z0 = c.z; Input in; in.throttle = 1; in.raw = true;
		int g = 1; while (t < 90 && c.z < 11500) { c.step(1.0 / 120, in); if (c.z - z0 > 0.305) t += 1.0 / 120; if (s60 == 0 && c.mph() >= 60) s60 = t; if (c.gear != g) { put("shift", { (double)c.gear, c.mph() }); g = c.gear; } if (q == 0 && c.z - z0 > 402.3) { q = t; vq = c.mph(); } }
		const double vt = c.mph(); c.place(10, 0, 26.82); const double zb = c.z; t = 0; Input br; br.brake = 1; br.raw = true; while (c.u > 0.3 && t < 9) { c.step(1.0 / 120, br); t += 1.0 / 120; }
		put("straight", { s60, q, vq, vt, (c.z - zb) * 3.281 });
	}
}
void lap(const Track& tr, const CarSpec& c) {
	LineOpts o; const Line qss = raceLine(tr, &c, o); put("qss", { qss.time });
	o.grip = 0.95; o.brake = 0.92; o.margin = 1.35; const Line l = raceLine(tr, &c, o); Car k(c, tr); Driver d(k, l, 1); k.place(0, l.d[0], l.v[0] * 0.95);
	double t = 0, off = 0, air = 0, ph = 0, vm = 0; int hits = 0, f = 0;
	while (k.dist < tr.length && t < 640) { k.step(1.0 / 120, d.drive(1.0 / 120)); t += 1.0 / 120; vm = max(vm, k.mph()); if (k.off) off += 1.0 / 120; if (k.hit > 1 && ph <= 1) hits++; ph = k.hit; air = max(air, k.air); if (++f % 120 == 0) put("lapat", { k.x, k.y, k.z, k.s, k.u, k.v }); }
	put("laptime", { t }); put("lapsum", { l.time, vm, off, (double)hits, air });
}
void rails(const Track& tr) {
	const Line w = worldLine(tr); const Profiles P = profiles(tr, w, cars);
	for (const CarSpec& c : cars.all) {
		Rail r(c, tr, P.prof.at(c.id)); r.place(tr.circuit ? 0 : 5); double t = 0, m = 0; int gears = 0, f = 0;
		while ((tr.circuit ? r.lap < 1 : r.s < tr.length - 80) && t < 900) { r.step(1.0 / 60); t += 1.0 / 60; m = max(m, r.mph()); gears |= 1 << r.gear; if (++f % 60 == 0) put("railat", { r.x, r.y, r.z, r.s, r.v, r.rpm }); }
		put("laptime", { t }); put("railsum", { P.prof.at(c.id).time, m, (double)gears, (double)r.shiftN, P.grips.count(c.id) ? P.grips.at(c.id) : 0 });
	}
}
// tools/sim/easy.mjs
void easies(const Track& tr) {
	const Line w = worldLine(tr); const Profiles P = profiles(tr, w, cars); const int hg[3][2] = { { 1, 0 }, { 1, 1 }, { 0, 0 } };
	for (const CarSpec& c : cars.all) for (const auto& [hands, gas] : hg) {
		Car k(c, tr); k.place(tr.circuit ? 190 : 40, tr.circuit ? 0 : -tr.width / 4, 15); Easy e(k, w, P.prof.at(c.id)); std::vector<double> q; size_t head = 0; double t = 0, off = 0, st = 0, ph = 0, vm = 0; int hits = 0, resets = 0, f = 0; const double end = tr.closed ? tr.length + 190 : tr.length - 160;
		while (k.dist < end && t < 900 && (hands || t < 60)) {
			const double u = max(5, k.u), L = 6 + u * .6; const Pt p = tr.point(k.s + L, e.line.d[tr.wrap((int)jsround((k.s + L) / tr.step))]); const double dx = p.x - k.x, dz = p.z - k.z, S = js::sin(k.yaw), C = js::cos(k.yaw), a = js::atan2(dx * C - dz * S, dx * S + dz * C) - js::atan2(k.v, u) * .5 - (k.r - u * w.k[tr.wrap((int)jsround(k.s / tr.step))]) * .25;
			q.push_back(a); const double seen = q.size() - head > 6 ? q[head++] : 0, key = !hands || std::fabs(seen) < .022 ? 0 : sign(seen), rate = key == 0 ? 5.5 : sign(key) != sign(st) ? 6.5 : 2.6 - min(1, u / 70) * .9; st += max(-rate / 30, min(rate / 30, key - st));
			Input in; in.throttle = gas; in.steer = st; k.step(1.0 / 30, e.drive(1.0 / 30, in)); t += 1.0 / 30; vm = max(vm, k.mph()); if (k.off) off += 1.0 / 30; if (k.hit > 1.2 && ph <= 1.2) hits++; ph = k.hit; if (e.stuck > 1.6) { resets++; e.stuck = 0; k.reset(k.s, 0); }
			if (++f % 30 == 0) put("easyat", { k.x, k.y, k.z, k.s, k.u, k.v });
		}
		put("laptime", { t }); put("easysum", { (double)(k.dist >= end), P.prof.at(c.id).time, off, (double)hits, (double)resets, vm, (double)(int)(e.clean / e.t * 100) });
	}
}
}
int main(int argc, char** argv) {
	if (argc < 3) return 2; root = argv[1]; if (!cars.load(root + "/data/cars.json")) return 2;
	const std::string job = argv[2]; const size_t a = job.find(':'), b = job.find(':', a + 1); const std::string kind = job.substr(0, a), id = a == std::string::npos ? "flat" : job.substr(a + 1, b - a - 1);
	Track tr; if (!road(tr, id, kind == "probe" || kind == "trace")) return 2;
	if (kind == "probe") probe(tr); else if (kind == "trace") trace(tr); else if (kind == "straight") straight(tr); else if (kind == "lap") lap(tr, *cars.get(job.substr(b + 1))); else if (kind == "rail") rails(tr); else if (kind == "easy") easies(tr); else return 2;
	return 0;
}
