// The driving without a picture: how the cars, Easy and the race behave, in seconds. Run through native/sim.sh, which builds it:
//   sim specs              0-60, quarter mile, top speed and braking on a flat road, beside the published figures
//   sim laps [roads]       the rivals' lap times on every road, and a test driver's on the circuits
//   sim easy [roads] [cars]   Easy driven by a stand-in for a person: left and right keys only, a fifth of a second late, aiming at the painted line; with and without the gas held, with Power Drift, and with nobody steering, which must not give a clean drive
//   sim race [roads] [cars]   the same person racing the other two, tidy, average and clumsy: Easy should be won by the first, close for the second and lost by the third
//   sim drift [cars]       how each car slides on a flat pad, with stability control on, Sport and off, by someone who only holds the wheel and by someone who catches it
#include "../core/race.h"
#include "../src/json.h"
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <fstream>
#include <map>
#include <memory>
#include <sstream>
using namespace tp;
static std::string root = "build/native"; static Cars cars; static std::string T(double t) { char b[32]; snprintf(b, 32, "%d:%05.2f", int(t / 60), std::fmod(t, 60)); return b; }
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
int main(int n, char** a) {
	const std::string job = n > 1 ? a[1] : ""; if (!cars.load(root + "/data/cars.json")) { puts("no data: run node native/tools/core-data.mjs"); return 2; } const char* all = "bigsur,drag,ring,laguna,sebring,vir,roadamerica"; int bad = 0;
	if (job == "specs") bad = specs(); else if (job == "drift") bad = drift(n > 2 ? a[2] : "tsg"); else for (const std::string& r : list(n > 2 ? a[2] : all)) bad += job == "easy" ? easy(r, n > 3 ? a[3] : "t") : job == "race" ? race(r, n > 3 ? a[3] : "t") : job == "laps" ? laps(r) : 1; return bad ? 1 : 0;
}
