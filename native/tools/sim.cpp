// The driving without a picture: how the cars, Easy and the race behave, in seconds. Run through native/sim.sh, which builds it:
//   sim specs              0-60, quarter mile, top speed and braking on a flat road, beside the published figures
//   sim laps [roads]       the rivals' lap times on every road, and a test driver's on the circuits
//   sim easy [roads] [cars]   Easy driven by a stand-in for a person: left and right keys only, a fifth of a second late, aiming at the painted line; with and without the gas held, with Power Drift, and with nobody steering, which must not give a clean drive
//   sim race [roads] [cars]   the same person racing the other two, tidy, average and clumsy: Easy should be won by the first, close for the second and lost by the third
//   sim walls [roads]      drives at every wall on the map, at three angles and two speeds, then wanders for twenty minutes, and says where the car got through one
//   sim manual [roads] [cars]   Manual by that person with every help off: careful pedals, then pedals that are all or nothing. The first should get round, the second should spin and be able to go on
//   sim bump                one wall, hit at three angles and three speeds: what the car does next
//   sim feel [cars]        what an instrumented test would read off: skidpad, lean, dive and squat per g, which end lets go first, stopping, the gas out of a bend, and what a lift, the brakes or the gas do to a car already at its limit in a bend
//   sim drift [cars]       how each car slides on a flat pad, with stability control on, Sport and off, by someone who only holds the wheel and by someone who catches it
#include "../core/race.h"
#include "../src/json.h"
#include <array>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <fstream>
#include <map>
#include <memory>
#include <sstream>
using namespace tp;
static std::string root = getenv("ROOT") ? getenv("ROOT") : "build/native"; static Cars cars; static std::string T(double t) { char b[32]; snprintf(b, 32, "%d:%05.2f", int(t / 60), std::fmod(t, 60)); return b; }
static std::vector<std::string> list(const char* s) { std::vector<std::string> o; std::stringstream w(s); std::string x; while (std::getline(w, x, ',')) o.push_back(x); return o; }
static bool road(Track& t, const std::string& id, bool land = true) { if (!t.load(root + (id == "flat" ? "/check/flat" : "/roads/" + id))) { printf("no road %s\n", id.c_str()); return false; } if (!land) t.bare.clear(); return true; }
// a person on two keys. late: seconds behind. shake: how far off they aim, metres. numb: how far off they let it get before they act
struct Hands { double late = .2, shake = 0, numb = .022; double st = 0, aim = 0, ph = 0; std::vector<double> q; size_t head = 0;
	double steer(const Car& k, const Line& l, const Line& w, double dt, double shift) {
		const Track& tr = k.tr; ph += dt; const double u = max(5, k.u), L = 6 + u * .6, off = shake * (std::sin(ph * .71) + .6 * std::sin(ph * 1.93 + 1)); aim += clamp(shift - aim, -2.5 * dt, 2.5 * dt); const Pt p = tr.point(k.s + L, clamp(l.d[tr.wrap((int)jsround((k.s + L) / tr.step))] + aim + off, -tr.width / 2 + 1, tr.width / 2 - 1));
		const double dx = p.x - k.x, dz = p.z - k.z, S = std::sin(k.yaw), C = std::cos(k.yaw); q.push_back(std::atan2(dx * C - dz * S, dx * S + dz * C) - std::atan2(k.v, u) * .5 - (k.r - u * w.k[tr.wrap((int)jsround(k.s / tr.step))]) * .25);
		const double seen = q.size() - head > size_t(late / dt + .5) ? q[head++] : 0, key = std::fabs(seen) < numb ? 0 : sign(seen), rate = key == 0 ? 5.5 : sign(key) != sign(st) ? 6.5 : 2.6 - min(1, u / 70) * .9; return st += clamp(key - st, -rate * dt, rate * dt);
	} };
static int easy(const std::string& id, const std::string& who) {
	Track tr; if (!road(tr, id, false)) return 1; const Line w = worldLine(tr); const Profiles P = profiles(tr, w, cars); int bad = 0; const int WAY[4][3] = { { 1, 0, 0 }, { 1, 1, 0 }, { 1, 1, 1 }, { 0, 0, 0 } };
	for (const CarSpec& c : cars.all) if (who.find(c.id) != std::string::npos) for (const auto& [hands, gas, drift] : WAY) {
		Car k(c, tr); k.place(tr.circuit ? 190 : 40, tr.circuit ? 0 : -tr.width / 4, 15); Easy e(k, w, P.prof.at(c.id)); e.drift = drift; Hands h; double t = 0, off = 0, ph = 0, vm = 0, peak = 0, flow = 0; int hits = 0, resets = 0; const double end = tr.closed ? tr.length + 190 : tr.length - 160, dt = 1 / 30.; std::map<int, int> where;
		while (k.dist < end && t < 900 && (hands || t < 60)) { Input in; in.throttle = gas; in.steer = hands ? h.steer(k, e.line, w, dt, 0) : 0; k.step(dt, e.drive(dt, in)); t += dt; flow += e.flow * dt; vm = max(vm, k.mph()); if (k.speed() > 8) peak = max(peak, std::fabs(std::atan2(k.v, max(3, k.u))) * 57.3); if (k.off) { off += dt; where[int(k.s / 50) * 50] = 1; } if (k.hit > 1.2 && ph <= 1.2) hits++; ph = k.hit; if (e.stuck > 1.6) { resets++; e.stuck = 0; k.reset(k.s, 0); } }
		const bool done = k.dist >= end, ok = hands ? done && (!drift || (peak > 5 && peak < 20)) && off < t * (gas ? .06 : .02) && resets < 1 + gas && hits < 3 + gas * 3 : off > 1 || hits > 0 || resets > 0 || e.clean < e.t * .6; bad += !ok; std::string at; int n = 0; for (auto& q : where) if (n++ < 8) at += " " + std::to_string(q.first);
		printf("%s %-11s %s %-22s %s (limit %s) off %4.1f s, hits %d, resets %d, top %3.0f mph, slide %2.0f, clean %3.0f%%, flow %.2f%s\n", ok ? "ok  " : "FAIL", id.c_str(), c.id.c_str(), drift ? "keys, gas, Power Drift" : gas ? "keys, gas held" : hands ? "keys" : "no hands", done ? T(t).c_str() : "stopped", T(P.prof.at(c.id).time).c_str(), off, hits, resets, vm, peak, e.clean / e.t * 100, flow / t, at.c_str());
	}
	return bad;
}
struct Result { int place = 1, touches = 0, best = 0, passes = 0, lost = 0, resets = 0; double t = 0, flow = 0, off = 0, rub = 0, tow = 0, hard = 0, last = 0; bool done = false; };
static Result run(const Track& tr, const Line& w, const Profiles& P, const CarSpec& c, Hands h, double dodge, bool tell) {
	Result o; Car k(c, tr); const double s0 = tr.circuit ? 190 : 40, lat = tr.circuit ? 0 : -tr.width / 4, dt = 1 / 60.; k.place(s0, lat, tr.circuit ? 24 : 13); Easy e(k, w, P.prof.at(c.id)); e.drift = true; Race R(k, w, e); std::vector<std::unique_ptr<Rail>> rs; int i = 0, seen = 0;
	for (const CarSpec& q : cars.all) if (&q != &c) { rs.push_back(std::make_unique<Rail>(q, tr, P.prof.at(q.id))); rs.back()->place(s0 + 11 * (i + 1), tr.circuit ? i ? 1.5 : -1.5 : 0, k.u); R.add(*rs.back(), 11 * (i + 1), 0); i++; }
	const double end = tr.closed ? tr.length + 190 : tr.length - 160;
	while (k.dist < end && o.t < 900) {
		Ahead near; const bool some = R.closest(near); double shift = 0;
		for (const Rival& a : R.rivals) if (a.gap > -7 && a.gap < 20 && std::fabs(shift) < .1) { const double me = along(tr, e.line.d, k.s); if (a.gap < 6 || a.lat < 2.6) shift = a.r->d + ((a.gap < 6 ? k.d > a.r->d : a.r->d < 0) ? 2.7 : -2.7) * dodge - me; if ((shift > 0) == (me + shift > a.r->d) && std::fabs(me - a.r->d) > 2.7) shift = 0; } // they go round what is in the way
		Input in; in.throttle = 1; in.steer = h.steer(k, e.line, w, dt, shift); k.step(dt, e.drive(dt, in, some ? &near : nullptr)); if (e.stuck > 1.6) { e.stuck = 0; o.resets++; k.reset(k.s, tr.circuit ? 0 : -tr.width / 4); k.place(k.s, k.d, 7); } R.step(dt, false); o.t += dt;
		o.flow += e.flow * dt; o.off += k.off * dt; o.rub += (R.rub.level > 0) * dt; o.tow += R.tow * dt; o.hard = max(o.hard, R.hit.strength); if (R.saidN != seen) { seen = R.saidN; o.passes += R.said == Said::Pass; o.lost += R.said == Said::Passed; if (R.said == Said::Pass || R.said == Said::Passed) o.last = k.dist / end; if (tell) printf("   %s at %.0f: %s %d\n", T(o.t).c_str(), k.s, (const char*[]){ "", "PASS", "PASSED", "BENDS", "SLIDE", "TOW", "HIT" }[(int)R.said], R.n); }
		if (R.hit.strength > 0 && tell) printf("   %s at %.0f: knock %.2f against %s, gaps %.1f %.1f\n", T(o.t).c_str(), k.s, R.hit.strength, (const char*[]){ "a car", "a rail", "concrete", "a bank" }[R.hit.kind], R.rivals[0].gap, R.rivals[1].gap);
	}
	for (const Rival& a : R.rivals) o.place += a.gap > 0; o.touches = R.touches; o.best = R.best; o.flow /= o.t; o.done = k.dist >= end; return o;
}
static int race(const std::string& id, const std::string& who) {
	Track tr; if (!road(tr, id)) return 1; const Line w = worldLine(tr); const Profiles P = profiles(tr, w, cars); struct Person { const char* name; Hands h; double dodge; } PP[] = { { "tidy", { .2, .15 }, 1 }, { "average", { .28, .75, .03 }, .9 }, { "clumsy", { .38, 1.7, .05 }, .7 } }; const bool tell = getenv("TELL"); const int N = tell ? 1 : 12; int bad = 0;
	for (const CarSpec& c : cars.all) if (who.find(c.id) != std::string::npos) for (const Person& pp : PP) {
		int won[4] = {}, done = 0; Result s; for (int i = 0; i < N; i++) { Hands h = pp.h; h.ph = i * 2.7; if (tell) printf("-- %s %s\n", c.id.c_str(), pp.name); const Result r = run(tr, w, P, c, h, pp.dodge, tell); won[r.place]++; done += r.done; s.t += r.t / N; s.flow += r.flow / N; s.off += r.off / N; s.rub += r.rub / N; s.tow += r.tow / N; s.touches += r.touches; s.passes += r.passes; s.lost += r.lost; s.best = std::max(s.best, r.best); s.hard += r.hard / N; s.last += r.last / N; s.resets += r.resets; }
		printf("%-11s %s %-8s first %2d, second %2d, third %2d of %d  %s  flow %.2f, off %4.1f s, resets %.1f, touches %4.1f (hardest %.2f), rubbing %4.1f s, tow %5.1f s, passes %.1f, lost %.1f, last change of place at %2.0f%%, bends in a row %d\n", id.c_str(), c.id.c_str(), pp.name, won[1], won[2], won[3], N, T(s.t).c_str(), s.flow, s.off, double(s.resets) / N, double(s.touches) / N, s.hard, s.rub, s.tow, double(s.passes) / N, double(s.lost) / N, s.last * 100, s.best); if (done < N) bad++;
	}
	return bad;
}
static int specs() {
	Track tr; if (!road(tr, "flat")) return 1; std::ifstream f(root + "/data/cars.json"); std::stringstream s; s << f.rdbuf(); const Json J = Json::parse(s.str()); int bad = 0;
	for (const CarSpec& sp : cars.all) {
		Car c(sp, tr); c.place(10, 0, 0); c.stage(); double t = 0, s60 = 0, q = 0, vq = 0; const double z0 = c.z; Input in; in.throttle = 1; in.raw = true; while (t < 90 && c.z < 11500) { c.step(1 / 120., in); if (c.z - z0 > .305) t += 1 / 120.; if (s60 == 0 && c.mph() >= 60) s60 = t; if (q == 0 && c.z - z0 > 402.3) { q = t; vq = c.mph(); } }
		const double top = c.mph(); c.place(10, 0, 26.82); const double zb = c.z; Input br; br.brake = 1; br.raw = true; for (t = 0; c.u > .3 && t < 9; t += 1 / 120.) c.step(1 / 120., br);
		const Json& P = J["cars"][sp.id.c_str()]; const double p60 = P["sixty"].n, pt = P["top"].n; const bool ok = std::fabs(s60 - p60) < .35 && std::fabs(top - pt) < 5; bad += !ok; printf("%s %-14s 0-60 %.2f (%.1f)  1/4 %.2f @ %.0f (%.1f)  top %.0f (%.0f)  60-0 %.0f ft\n", ok ? "ok  " : "FAIL", sp.name.c_str(), s60, p60, q, vq, P["quarter"].n, top, pt, (c.z - zb) * 3.281);
	}
	return bad;
}
static int manual(const std::string& id, const std::string& who) {
	Track tr; if (!road(tr, id, false)) return 1; const Line w = worldLine(tr); const Profiles P = profiles(tr, w, cars); int bad = 0; const double ASSIST[] = { .8, .55 };
	for (const CarSpec& c : cars.all) if (who.find(c.id) != std::string::npos) for (int help : { 0, 1 }) for (int rough : { 0, 1 }) {
		LineOpts o; o.grip = tr.circuit ? .84 : .58; o.brake = tr.circuit ? .72 : .5; if (!tr.circuit) o.cap = 34; Line l = raceLine(tr, &c, o); if (!tr.circuit) for (size_t i = 0; i < l.d.size(); i++) l.d.set(i, w.d[i]); Car k(c, tr); k.place(tr.circuit ? 190 : 40, 0, 15); k.psm = help; Driver d(k, l, rough ? 1.04 : 1); Hands h; double t = 0, off = 0, peak = 0, dt = 1 / 60.; int spins = 0, resets = 0, caught = 0, state = 0; double still = 0; const double end = tr.closed ? tr.length + 190 : tr.length - 160; std::map<int, int> where;
		while (k.dist < end && t < 700 && resets < 40) { Input a = d.drive(dt), in; if (along(tr, l.v, k.s + k.u * .2) > k.u + 3) { a.throttle = max(a.throttle, rough ? 1 : .6); a.brake = 0; } in.assist = ASSIST[help]; in.throttle = a.throttle; in.brake = a.brake; if (rough) { in.throttle = a.throttle > .3; in.brake = a.brake > .18; } in.steer = h.steer(k, l, w, dt, 0); k.step(dt, in); t += dt; off += k.off * dt; const double B = k.speed() > 5 ? std::fabs(std::atan2(k.v, k.u)) * 57.2958 : 0; peak = max(peak, min(B, 90)); if (B > 70 && state < 2) { state = 2; spins++; where[int(k.s / 50) * 50]++; } else if (B > 10 && !state) state = 1; else if (B < 4) { caught += state == 1; state = 0; } double rel = k.yaw - tr.h[k.i]; rel = std::fabs(std::atan2(std::sin(rel), std::cos(rel))); still = k.speed() < 1.5 || rel > 1.9 ? still + dt : 0; if (still > 1.6) { still = 0; resets++; k.reset(k.s, 0); } }
		const bool ok = k.dist >= end && (rough || spins <= 1 + (int)(tr.length / 3000)); /* careful pedals may still spin now and then: about once in two miles */ bad += !ok; std::string at; int n = 0; for (auto& q : where) if (n++ < 8) at += " " + std::to_string(q.first); printf("%s %-11s %s %-8s %-15s %s  spins %d, slides past 10 deg caught %2d, most %2.0f deg, off %4.1f s, put back %d%s%s\n", ok ? "ok  " : "FAIL", id.c_str(), c.id.c_str(), help ? "help on" : "all off", rough ? "all or nothing" : "careful pedals", k.dist >= end ? T(t).c_str() : "stopped", spins, caught, peak, off, resets, at.empty() ? "" : "; spun at", at.c_str());
	}
	return bad;
}
static int laps(const std::string& id) {
	Track tr; if (!road(tr, id, false)) return 1; const Line w = worldLine(tr); const Profiles P = profiles(tr, w, cars); int bad = 0;
	for (const CarSpec& c : cars.all) {
		Rail r(c, tr, P.prof.at(c.id)); r.place(tr.circuit ? 0 : 5); double t = 0, m = 0; while ((tr.circuit ? r.lap < 1 : r.s < tr.length - 80) && t < 900) { r.step(1 / 60.); t += 1 / 60.; m = max(m, r.mph()); } printf("%-11s %-14s rival %s, profile %s, top %.0f mph", id.c_str(), c.name.c_str(), T(t).c_str(), T(P.prof.at(c.id).time).c_str(), m); if (!tr.closed) { puts(""); continue; }
		LineOpts o; o.grip = .95; o.brake = .92; o.margin = 1.35; const Line l = raceLine(tr, &c, o); Car k(c, tr); Driver d(k, l, 1); k.place(0, l.d[0], l.v[0] * .95); double off = 0, ph = 0; int hits = 0; for (t = 0; k.dist < tr.length && t < 640; t += 1 / 120.) { k.step(1 / 120., d.drive(1 / 120.)); if (k.off) off += 1 / 120.; hits += k.hit > 1 && ph <= 1; ph = k.hit; }
		printf("; test driver %s, off %.1f s, hits %d\n", T(t).c_str(), off, hits); bad += k.dist < tr.length;
	}
	return bad;
}
static int drift(const std::string& who) {
	Track tr; if (!road(tr, "flat")) return 1; tr.width = 900; const char* MOVE[] = { "gas", "lift", "trail" };
	for (const CarSpec& c : cars.all) if (who.find(c.id) != std::string::npos) for (int m = 0; m < 3; m++) { printf("%-14s %-6s", c.name.c_str(), MOVE[m]); for (double psm : { 1., .35, 0. }) for (int catches : { 0, 1 }) {
		Car k(c, tr); k.place(8000, 0, 23); k.psm = psm; k.autoShift = false; k.gear = k.shiftTo = 2; const double dt = 1 / 60., want = 1 / 50.; std::vector<std::pair<double, double>> q; size_t head = 0; double t = 0, st = 0, st0 = 0, peak = 0, held = 0, spin = 0;
		while (t < 7) { const double beta = std::atan2(k.v, max(3, k.u)); const bool hot = t > 2.5; q.push_back({ k.r, beta }); double r = 0, b = 0; if (q.size() - head > 12) { r = q[head].first; b = q[head++].second; } double s; if (!hot) { st0 = st; s = (want * k.u - k.r) * 1.1 + .55; } else s = catches ? st0 + (want * k.u - r) + b * 1.6 : st0; s = clamp(s, -1, 1); st += clamp(s - st, -dt * 6.5, dt * 6.5);
			Input in; in.steer = st; in.assist = psm >= 1 ? .55 : .8; if (hot) { in.throttle = m == 0; in.brake = m == 2 ? .35 : 0; } else in.throttle = clamp((23 - k.u) * .6 + .25, 0, 1); k.step(dt, in); t += dt; if (hot) { const double B = std::fabs(std::atan2(k.v, std::fabs(k.u))) * 57.2958; peak = max(peak, B); held += (B > 6 && B < 35) * dt; if (B > 70 || k.u < 0) { spin = t - 2.5; break; } if (k.speed() < 6) break; } }
		printf(" | %s%s %3.0f deg, held %.1f s%s", psm == 1 ? "on" : psm ? "Sport" : "off", catches ? ", caught" : "", peak, held, spin ? ", SPIN" : "");
		}
		puts("");
	}
	return 0;
}
// ---- feel: the numbers a road test would give, on a flat pad
constexpr double DEG = 57.2958; static double slipAngle(const Car& k) { return std::atan2(k.v, max(3, std::fabs(k.u))) * DEG; }
// keeps a car on a circle of radius R at speed v, turning left. Raw steering, so it is the car that is measured and not the help
struct Round { double st = 0, th = .2; Input drive(const Car& k, double R, double v, double dt) { const double g = k.u / R; st = clamp(st + (g - k.r) * dt * 2.2, -.05, .5); th = clamp(th + (v - k.u) * dt * .5, 0, 1); Input o; o.raw = true; o.assist = 0; o.steer = clamp(st + (g - k.r) * .25, -.1, .5); o.throttle = clamp(th + (v - k.u) * .35, 0, 1); return o; } };
static double pad(const CarSpec& c, const Track& tr, double R, bool tell) {
	Car k(c, tr); k.place(8000, 0, std::sqrt(R * 3)); k.psm = 0; k.autoShift = false; k.gear = k.shiftTo = R < 50 ? 2 : 3; Round m; const double dt = 1 / 120.; double v = k.u, best = 0, at5 = 0, st5 = 0, st2 = 0, roll = 0, F = 0, B = 0, lost = 0, y0 = 0, in = 0; 
	for (double t = 0; t < 120 && lost < 1; t += dt) { if (t > 4) v += .12 * dt * (R < 50 ? 1 : 1.6); k.step(dt, m.drive(k, R, v, dt)); y0 += (k.ay - y0) * dt * 2; const double g = y0 / 9.81; if (!at5 && g > .5) { at5 = k.body.roll * DEG / g; st5 = k.steer; in = min(k.load[0], k.load[2]); } if (!st2 && g > .32) st2 = k.steer - c.wb / R; if (g > best) { best = g; roll = k.body.roll * DEG; F = (k.slip[0] + k.slip[1]) / 2; B = (k.slip[2] + k.slip[3]) / 2; } lost = std::fabs(k.r * k.u) < best * 9.81 * .97 || std::fabs(slipAngle(k)) > 15 || k.steer > .42 ? lost + dt : 0; }
	if (tell) printf("  round a %3.0f m circle: %.2f g, leaning %.1f deg (%.1f a g). Front tyres at %.2f of their best slip, rear %.2f: %s\n", R, best, roll, at5, F, B, F > B * 1.05 ? "the front goes first" : B > F * 1.05 ? "the rear goes first" : "both go together"); (void)in; (void)st5; return best;
}
static int feel(const std::string& who) {
	Track tr; if (!road(tr, "flat")) return 1; tr.width = 900; const double dt = 1 / 120.;
	for (const CarSpec& c : cars.all) if (who.find(c.id) != std::string::npos) { printf("%s\n", c.name.c_str()); pad(c, tr, 30.5, true); const double lim = pad(c, tr, 100, true);
		{ Car k(c, tr); k.place(8000, 0, 27.78); const double z0 = k.z; Input q; q.brake = 1; q.raw = true; double top = 0, dive = 0, fr = 0, z60 = 0; while (k.u > .3) { k.step(dt, q); if (-k.ax > top) top = -k.ax; dive = max(dive, k.body.pitch * DEG); if (k.u > 15 && k.u < 20) fr = (k.load[0] + k.load[1]) / (k.load[0] + k.load[1] + k.load[2] + k.load[3]); if (!z60 && k.u < 26.82) z60 = k.z; } printf("  brakes, 100 km/h to rest: %.1f m (60 mph: about %.0f ft), %.2f g at most, nose down %.1f deg, %.0f%% of the weight on the front\n", k.z - z0, (k.z - z60) * 3.281, top / 9.81, dive, fr * 100); }
		for (int g : { 1, 2, 3 }) { Car k(c, tr); k.place(8000, 0, g == 1 ? 6 : g == 2 ? 14 : 22); k.psm = 0; k.autoShift = false; k.gear = k.shiftTo = g; Input q; q.raw = true; q.throttle = 0; for (double t = 0; t < 1; t += dt) k.step(dt, q); q.throttle = 1; double top = 0, squat = 0, rr = 0, spun = 0, to = 0; for (double t = 0; t < 1.6; t += dt) { k.step(dt, q); if (k.ax > top) { top = k.ax; rr = (k.load[2] + k.load[3]) / (k.load[0] + k.load[1] + k.load[2] + k.load[3]); } squat = min(squat, k.body.pitch * DEG); spun += max(k.slip[2], k.slip[3]) > 1.1 ? dt : 0; if (!to && k.ax > 0 && k.torque > .9 * torqueAt(c, k.rpm)) to = t; } printf("  gas to the floor in %d: %.2f g, nose up %.1f deg, %.0f%% of the weight on the rear, full pull after %.2f s, tyres past their best for %.1f s\n", g, top / 9.81, -squat, rr * 100, to, spun); }
		{ Car k(c, tr); k.place(8000, 0, 33); k.psm = 0; k.autoShift = false; k.gear = k.shiftTo = 4; Input q; q.raw = true; q.throttle = .25; for (double t = 0; t < 1; t += dt) k.step(dt, q); q.steer = .045; double t90 = 0, pk = 0, rpk = 0, tr90 = 0, rl = 0; std::vector<std::array<double, 3>> h; for (double t = 0; t < 3; t += dt) { k.step(dt, q); h.push_back({ k.ay, k.r, k.body.roll }); } const auto e = h.back(); for (size_t i = 0; i < h.size(); i++) { if (!t90 && h[i][0] > e[0] * .9) t90 = i * dt; if (!tr90 && h[i][2] > e[2] * .9) tr90 = i * dt; pk = max(pk, h[i][1]); rl = max(rl, h[i][2]); } rpk = pk / e[1]; printf("  a flick of the wheel at 74 mph: %.2f g, there in %.2f s, turning %.0f%% past before it settles; leans in %.2f s, %.0f%% past\n", e[0] / 9.81, t90, (rpk - 1) * 100, tr90, (rl / e[2] - 1) * 100); }
		// already in a bend near the limit, hands still: what each pedal does
		const char* MOVE[] = { "gas to the floor", "off the gas", "a little brake", "hard on the brakes" }; for (int m = 0; m < 4; m++) { printf("  in a bend at %.0f%% of its limit, %-18s", 97., MOVE[m]); for (double psm : { 1., .35, 0. }) { const double R = 60, v = std::sqrt(R * lim * 9.81 * .97); Car k(c, tr); k.place(8000, 0, v * .8); k.psm = 0; k.autoShift = false; k.gear = k.shiftTo = m == 0 ? 2 : 3; Round w; double want = v * .8; for (double t = 0; t < 14; t += dt) { want = min(v, want + dt * .8); k.step(dt, w.drive(k, R, want, dt)); } Input q = w.drive(k, R, v, dt); q.steer = k.steer; q.throttle = m == 0; q.brake = m == 2 ? .25 : m == 3 ? 1 : 0; k.psm = psm; const double r0 = k.r, u0 = k.u, b0 = slipAngle(k); double pk = 0, turn = 0, spin = 0, wide = 0; for (double t = 0; t < 3; t += dt) { k.step(dt, q); const double B = slipAngle(k); pk = std::fabs(B - b0) > std::fabs(pk) ? B - b0 : pk; if (t < .8) turn = std::fabs(k.r / k.speed() - r0 / u0) > std::fabs(turn) ? k.r / k.speed() - r0 / u0 : turn; wide = max(wide, k.slip[0]); if (std::fabs(B) > 70 || k.u < 0) { spin = t; break; } if (k.speed() < 4) break; } printf(" | %s: bend %+3.0f%%, tail out %3.0f deg%s", psm == 1 ? "on" : psm ? "Sport" : "off", turn / (r0 / u0) * 100, -pk, spin ? ", SPIN" : ""); } puts(""); }
	}
	return 0;
}
// the walls as the picture draws them, straight from the map: kept apart from the driving's own idea of them, which is what is being tested
struct Drawn { std::vector<std::array<double, 5>> seg; std::map<std::pair<int, int>, std::vector<int>> at; static constexpr double C = 25;
	explicit Drawn(const Track& t) { for (const auto& w : t.walls) for (size_t k = 1; k + 3 < w.size(); k += 2) { const int n = (int)seg.size(); seg.push_back({ w[k], w[k + 1], w[k + 2], w[k + 3], w[0] }); const double l = std::hypot(w[k + 2] - w[k], w[k + 3] - w[k + 1]); std::pair<int, int> was{ 1 << 30, 0 }; for (double q = 0; q <= l + 2; q += 2) { const double f = l > 0 ? min(1, q / l) : 0; const std::pair<int, int> c{ (int)std::floor((w[k] + (w[k + 2] - w[k]) * f) / C), (int)std::floor((w[k + 1] + (w[k + 3] - w[k + 1]) * f) / C) }; if (c != was) at[was = c].push_back(n); } } }
	int crossed(double ax, double az, double bx, double bz) const { const int i = (int)std::floor(bx / C), j = (int)std::floor(bz / C); for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) { const auto l = at.find({ i + a, j + b }); if (l == at.end()) continue; for (const int n : l->second) { const auto& s = seg[n]; auto side = [](double px, double pz, double qx, double qz, double x, double z) { return (qx - px) * (z - pz) - (qz - pz) * (x - px); }; if (side(s[0], s[1], s[2], s[3], ax, az) * side(s[0], s[1], s[2], s[3], bx, bz) < 0 && side(ax, az, bx, bz, s[0], s[1]) * side(ax, az, bx, bz, s[2], s[3]) < 0) return n; } } return -1; }
};
// one wall, hit at three angles and three speeds: how hard, what is left of the speed, which way the car ends up pointing against the wall, and how far it bounced off
static int bump() {
	Track tr; if (!road(tr, "flat")) return 1; for (const CarSpec& c : cars.all) for (double turn : { 10., 30., 80. }) { printf("%-14s %2.0f degrees", c.name.c_str(), turn); for (double mph : { 30., 70., 120. }) { Car k(c, tr); k.place(5000, 3, mph / 2.23694); k.yaw += turn / 57.2958; k.psm = 1; Input q; q.throttle = .3; double hard = 0, t = 0, off = 0, most = 0, first = -1; for (; t < 4 && (first < 0 || t < first + 1.5); t += 1 / 120.) { q.steer = 0; k.step(1 / 120., q); hard = max(hard, k.hit); if (k.hit > 1 && first < 0) first = t; if (first >= 0) { off = max(off, 9.25 - k.d); most = max(most, std::fabs(std::remainder(k.yaw - tr.h[0], 2 * PI)) * 57.3); } }
		printf(" | %3.0f mph: blow %4.1f m/s, then %3.0f mph at %4.0f deg (most %3.0f), %.1f m off it", mph, hard, k.mph(), std::remainder(k.yaw - tr.h[0], 2 * PI) * 57.3, most, off); } puts(""); }
	return 0;
}
static int walls(const std::string& id) {
	Track tr; if (!road(tr, id)) return 1; if (tr.walls.empty()) { printf("%-11s no mapped walls\n", id.c_str()); return 0; } const Drawn D(tr); const CarSpec& c = cars.all[0]; int runs = 0, through = 0, hits = 0, stuck = 0, jumps = 0; double worst = 0; std::map<int, int> where; const double dt = 1 / 60.;
	auto go = [&](Car& k, const Input& in) { const double ax = k.x, az = k.z; k.step(dt, in); const double far = std::hypot(k.x - ax, k.z - az); worst = max(worst, far - k.speed() * dt); if (far > k.speed() * dt + 1.5) { jumps++; if (getenv("TELL")) printf("  %s: moved %.1f m at %.0f, %.1f from the middle, against %d\n", id.c_str(), far, k.s, k.d, k.struck); } if (D.crossed(ax, az, k.x, k.z) < 0) return true; where[int(k.s / 50) * 50]++; return false; };
	for (double s = 0; s < tr.length; s += 9) for (int sd : { 1, -1 }) for (double turn : { .28, .75, 1.45 }) for (double v : { 22., 55. }) {
		Car k(c, tr); k.place(s, 0, v); k.yaw += sd * turn; runs++; bool in = true, hit = false; Input q; q.raw = true; q.throttle = 1; for (double t = 0; t < 3.2 && in; t += dt) { q.steer = t > 1.6 ? sd * .2 : 0; in = go(k, q); hit |= k.hit > 1; } through += !in; hits += hit;
	}
	const int straight = through; { uint32_t seed = 7; auto R = [&] { seed ^= seed << 13; seed ^= seed >> 17; seed ^= seed << 5; return seed * 2.3283064e-10; }; Car k(c, tr); k.place(190, 0, 20); Input q; q.reverse = true; double hold = 0, slow = 0; for (double t = 0; t < 1200; t += dt) { if ((hold -= dt) < 0) { hold = .4 + R() * 2.2; q.steer = R() * 2 - 1; q.throttle = R() < .85; q.brake = !q.throttle && R() < .7; } if (!go(k, q)) { through++; k.place(k.s, 0, 20); } slow = k.speed() < 1 ? slow + dt : 0; if (slow > 5) { stuck++; slow = 0; k.place(k.s, 0, 20); } } }
	std::string at; for (auto& q : where) at += " " + std::to_string(q.first) + (q.second > 1 ? "x" + std::to_string(q.second) : ""); const bool ok = !through && !jumps; printf("%s %-11s %d runs at the walls, %d hit something, %d got through; wandering, %d got through, stuck %d; moved %.1f m in one step at worst (%d over 1.5)%s%s\n", ok ? "ok  " : "FAIL", id.c_str(), runs, hits, straight, through - straight, stuck, worst, jumps, at.empty() ? "" : "; at", at.c_str()); return !ok;
}
int main(int n, char** a) {
	const std::string job = n > 1 ? a[1] : ""; if (!cars.load(root + "/data/cars.json")) { puts("no data: run node native/tools/core-data.mjs"); return 2; } const char* all = "bigsur,drag,ring,laguna,sebring,vir,roadamerica"; int bad = 0;
	if (job == "specs") bad = specs(); else if (job == "bump") bad = bump(); else if (job == "feel") bad = feel(n > 2 ? a[2] : "tsg"); else if (job == "drift") bad = drift(n > 2 ? a[2] : "tsg"); else for (const std::string& r : list(n > 2 ? a[2] : all)) bad += job == "easy" ? easy(r, n > 3 ? a[3] : "t") : job == "race" ? race(r, n > 3 ? a[3] : "t") : job == "manual" ? manual(r, n > 3 ? a[3] : "tsg") : job == "laps" ? laps(r) : job == "walls" ? walls(r) : 1; return bad ? 1 : 0;
}
