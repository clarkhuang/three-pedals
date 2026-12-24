#include "race.h"
namespace tp {
static double smooth(double x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
static constexpr double LONG = 4.5, WIDE = 1.88; // a 911 is 4.5 m long and 1.85 m wide
Race::Race(Car& car, const Line& l, Easy& ea) : k(car), tr(car.tr), line(l), e(ea) {}
void Race::add(Rail& r, double gap, double pass) { Rival a; a.r = &r; a.gap = a.lane = gap; a.ahead = a.front = gap > 0; a.pass = pass; a.d0 = r.d; rivals.push_back(a); }
void Race::say(Said s, int q, double hush) { if (quiet > 0) return; said = s; n = q; saidN++; quiet = hush; }
Knock Race::beside(bool left) const {
	switch (k.struck) { case CONCRETE: case BUILDING: return KNOCK_CONCRETE; case FENCE: return KNOCK_RAIL; case TYRES: return KNOCK_TYRES; case TREE: return KNOCK_EARTH; }
	if (tr.id == "ring") return KNOCK_RAIL; if (tr.circuit) return KNOCK_CONCRETE; const double sd = left ? 1 : -1; const Pt p = tr.point(k.s, sd * (tr.width / 2 + 9)); // Big Sur and the Dragon: a rail where the ground falls away, as js/road.js builds it, and a bank everywhere else
	return tr.at(k.s).y - tr.height(p.x, p.z) > 2.6 && (tr.sp.empty() || tr.ap[tr.wrap((int)jsround(k.s / tr.step))] > 3) ? KNOCK_RAIL : KNOCK_EARTH;
}
bool Race::closest(Ahead& o) const { bool some = false; for (const Rival& a : rivals) if (a.gap > -7 && a.gap < 40 && (!some || std::fabs(a.gap) < std::fabs(o.gap))) { o = { a.gap, a.lat, a.r->v, a.r->d }; some = true; } return some; }
// Easy is a race worth winning: you start last, the others keep your own average pace and come back to you one at a time. A clean line brings them back sooner, a messy one lets them go.
// They hold their lane beside you, cover it once when you come up behind, the second harder than the first, and over the last quarter they close in: a clean run holds them, a mistake does not
void Race::chase(Rival& a, int i, double dt) {
	Rail& r = *a.r; const double v = max(8, r.prof(r.line.v, k.s) * r.base), gap = a.gap, nerve = i ? .9 : .5; a.kr += (clamp(k.speed() / v, .4, tr.circuit ? 1.15 : 1.5) - a.kr) * min(1, dt / 3.5); a.fl += (e.flow - a.fl) * min(1, dt / 18);
	const double done = clamp(k.dist / (tr.length - (tr.closed ? 0 : 160)), 0, 1); double want = 13 + 11 * i - (24 + 13 * i) * smooth((done - .10 - .22 * i) / .42) + (.80 - a.fl) * 60 + (i ? 12 : 6) * smooth((done - .74) / .14);
	if (want < -3) a.front = false; else if (want > 3) a.front = true; want = a.front ? max(want, 8) : min(want, -8); // clear ahead or clear behind: they pass, or are passed, and do not hang beside you
	const double most = tr.circuit ? 1.14 : 1.55; r.pace = clamp(a.kr * (1 + clamp((want - gap) / 70, -.13, .11)), .35, most);
	const double away = r.d > k.d ? 1 : -1, room = 2.2 - .22 * nerve, mine = r.prof(r.line.d, r.s), top = tr.width / 2 - 1.05; a.guard -= dt; auto next = [&] { double to = k.d + away * room; if (std::fabs(to) > top) to = away * top; return to - mine; }; // next to you, wherever the racing line goes
	if (std::fabs(gap) < 6.5) r.want = next(); // side by side: room for two, no more
	else if (gap < 0 && gap > -15 && r.v > k.speed() - 1) { if (a.lat < 2.3) r.want = next(); } // coming past
	else if (tr.circuit && gap > 6 && gap < 24 && k.speed() > r.v + .4 && a.guard < 6 - 5 * nerve && a.guard > -90) { if (a.guard <= 0) a.guard = 9; if (a.guard > 9 - 1.6 - nerve) r.want += clamp(k.d - r.d, -1, 1) * dt * 1.5 * nerve; } // one move to cover
	else if (std::fabs(gap) > 18 || a.guard < 0) r.want *= 1 - dt * .5;
	if (std::fabs(gap) < 8) r.pace *= 1 + (tr.width < 8 ? .09 : .04) * sign(want - gap); // get it over with, on a narrow road above all
	if (rivals.size() > 1) { const Rival& q = rivals[i ? 0 : 1]; if (gap > q.gap && gap - q.gap < 9) r.pace *= 1.03; else if (q.gap > gap && q.gap - gap < 9) r.pace *= .97; }
}
// Manual: company rather than a race. On a circuit they keep their own pace, on the road they pass and are passed
void Race::cruise(Rival& a, int i, double dt) {
	Rail& r = *a.r; const double gap = a.gap;
	if (tr.circuit) { r.pace = gap > 260 ? .86 : gap < -200 ? 1.06 : 1; if (std::fabs(gap) < 9 && a.lat < 2.3) r.want = clamp(r.want + (r.d > k.d ? 1 : -1) * dt * (std::fabs(gap) < 5.6 ? 1.7 : 5), -3.2, 3.2); else if (std::fabs(gap) > 25) r.want *= 1 - dt * .4; return; }
	auto part = [&](double q) { const double x = std::sin(t * 12.9898 + i * 78.233 + q) * 43758.5453; return x - std::floor(x); };
	a.pass -= dt; const bool by = a.pass < 0 && a.pass > -7.5; if (a.pass < -7.5) { a.pass = 26 + part(1) * 18; a.lane = a.lane > 0 ? -12 - part(2) * 6 : 12 + part(3) * 8; } if (rivals.size() > 1 && std::fabs(rivals[i ? 0 : 1].lane - a.lane) < 9) a.lane += sign(a.lane) * 13;
	const double tg = by ? .6 : a.lane; r.pace = clamp(k.speed() / max(6, r.prof(r.line.v, r.s)) + (tg - gap) * .030, .02, 1.32); r.want = by || (std::fabs(gap) < 7 && a.lat < 2.6) || (sign(tg) != sign(gap) && std::fabs(gap) < 14) ? 3.35 : 0;
}
// two cars in the same place: a knock worked out from how fast they close, then the drag of leaning on each other
void Race::touch(Rival& a, double dt) {
	Rail& r = *a.r; const double dr = (r.d - a.d0) / max(dt, 1e-4), over = LONG - std::fabs(a.gap), in = WIDE - a.lat; a.d0 = r.d; a.hitT -= dt; if (over <= 0 || in <= 0) { a.touching = false; return; }
	const double h = tr.h[k.i], H = js::sin(h), K = js::cos(h), S = js::sin(k.yaw), C = js::cos(k.yaw), wx = S * k.u + C * k.v, wz = C * k.u - S * k.v, ahead = a.gap > 0 ? 1 : -1, sd = k.d > r.d ? 1 : -1; double vf = wx * H + wz * K, vl = wx * K - wz * H, strength = 0, side = -sd * .8, fault = 1;
	if (!a.touching && in > .35 && over < 1.6 && (vf - r.v) * ahead > .3) { // nose to tail
		const double c = (vf - r.v) * ahead, J = c * .62; fault = ahead > 0 ? 1 : 0; vf -= ahead * J; r.v = max(0, r.v + ahead * J); k.r += clamp(ahead * (r.d - k.d) * c * .05, -.45, .45); strength = .14 + c * .095; side = -sd * .2; r.s += ahead * min(over, .6);
	} else { // side to side
		const double c = (dr - vl) * sd; fault = clamp(-vl * sd / max(c, .1), 0, 1); if (c > 0) { const double J = c * .68; vl += sd * J; r.want = clamp(r.want - sd * min(c, 3) * .12, -3.2, 3.2); if (c > .45) { k.r += clamp(sd * a.gap * J * .10, -.5, .5); strength = .10 + c * .15; } }
		const double slip = vf - r.v, drag = min(std::fabs(slip), 1.1 * dt) * sign(slip) + .8 * dt; vf -= drag; r.v = max(0, r.v - .8 * dt + (drag - .8 * dt) * .6); rub.level = max(rub.level, clamp(.45 + in * 1.5 + max(0, c) * .2, 0, 1)); rub.slip = 2 + std::fabs(slip); rub.side = -sd; rub.kind = KNOCK_CAR; lose(.20 * dt * fault);
		const double mv = min(in * .5, 2.4 * dt), up = tr.point(k.s, k.d + sd * mv).y - tr.point(k.s, k.d).y; k.x += K * sd * mv; k.z -= H * sd * mv; k.y += up; k.lift(up); r.want = clamp(r.want - sd * 1.5 * dt, -3.2, 3.2); // a shove along the road's own surface: up a steep bank a sudden one threw the car in the air
	}
	a.touching = true; const double nx = vf * H + vl * K, nz = vf * K - vl * H; k.u = S * nx + C * nz; k.v = C * nx - S * nz;
	if (strength > .16 && a.hitT <= 0) { a.hitT = .4; touches++; spoilt = true; hit = { min(1, strength), side, KNOCK_CAR }; lose((.06 + .30 * min(1, strength)) * fault); /* only for what was your own doing */ if (strength > .4) say(Said::Hit, 0, 2.5); }
}
// what driving well earns in Easy: the pace that Flow buys, and a word now and then
void Race::credit(double dt, bool over) {
	const double kk = along(tr, line.k, k.s), g = std::fabs(kk) * k.u * k.u, out = std::fabs(k.d - along(tr, e.line.d, k.s)); bool near = false; for (const Rival& a : rivals) near |= std::fabs(a.gap) < 16;
	const bool in = g > 3.2 || (bend && g > 2.0); if (in) { if (!bend) { bend = true; bendOut = 0; spoilt = k.off; } bendOut = max(bendOut, max(0, out - (near ? 2 : 0))); if (k.off || k.hit > 1.2) spoilt = true; }
	else if (bend && (wide += dt) > .25) { bend = false; wide = 0; if (!spoilt && bendOut < 1.5) { bends++; best = max(best, bends); e.flow = min(1, e.flow + .03); if (easy && !over && (bends == 3 || bends % 5 == 0)) { e.flow = min(1, e.flow + .05); say(Said::Bends, bends, 2.6); } } else bends = 0; }
	const double beta = std::fabs(js::atan2(k.v, max(3, k.u))); if (beta > .075 && k.u > 9 && !k.off && k.hit < 1) { slideT += dt; slideOff = 0; } else if (slideT > 0 && (slideOff += dt) > .25) { if (slideT > 1.3 && !k.off && k.hit < 1 && !over) { e.flow = min(1, e.flow + .05); if (easy) say(Said::Slide, (int)(slideT * 10), 6); } slideT = 0; }
}
void Race::step(double dt, bool over) {
	t += dt; quiet -= dt; hit.strength = 0; rub.level = wall.level = 0; const double L = tr.length; bool draft = false;
	for (size_t i = 0; i < rivals.size(); i++) {
		Rival& a = rivals[i]; Rail& r = *a.r; auto measure = [&] { double g = r.s - k.s; if (tr.closed) g = std::fmod(std::fmod(g + L / 2, L) + L, L) - L / 2; a.gap = g; a.lat = std::fabs(r.d - k.d); }; measure();
		if (easy) chase(a, (int)i, dt); else cruise(a, (int)i, dt); if (a.gap < -4 && a.gap > -9 && a.lat < 1.7 && r.v > k.speed()) r.v = max(0, k.speed()); // they do not run into the back of you
		r.step(dt); measure(); touch(a, dt); draft |= a.gap > 5 && a.gap < 36 && a.lat < 1.5 && k.speed() > 22;
		if (a.ahead && a.gap < -3.5) { a.ahead = false; if (!over) { if (easy) e.flow = min(1, e.flow + .06); quiet = 0; say(Said::Pass, (int)i, 2.2); } } else if (!a.ahead && a.gap > 3.5) { a.ahead = true; if (!over) say(Said::Passed, (int)i, 2.2); }
	}
	const double was = tow; tow += clamp((draft ? 1 : 0) - tow, -dt / .7, dt / 1.3); k.wake = tow; e.tow = tow; if (easy && was < .9 && tow >= .9 && !over) say(Said::Tow, 0, 3);
	const bool left = k.struck == VERGE ? k.d > 0 : k.hitSide > 0; wallT -= dt; if (k.hit > 1.2 && wallT <= 0) { wallT = .4; touches++; spoilt = true; bends = 0; const double q = min(1, .12 + (k.hit - 1) * .075); hit = { q, left ? 1. : -1., beside(left) }; lose(.08 + .35 * q); if (q > .4) say(Said::Hit, 1, 2.5); }
	if (k.rub > .5 && k.speed() > 2) { wall.level = clamp(.35 + k.speed() / 45, 0, 1); wall.slip = k.speed(); wall.side = left ? 1 : -1; wall.kind = beside(left); lose(.16 * dt); }
	credit(dt, over);
}
}
