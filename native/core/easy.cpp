// Easy: the car takes gas, brakes and gears at the best pace the road allows and the player only steers. Manual with `lift`: letting off the gas brakes.
#include "easy.h"
#pragma clang fp contract(off)
namespace tp {
using js::sin; using js::cos; using js::atan; using js::atan2;
namespace { constexpr double G = 9.81; }
Easy::Easy(Car& car, const Line& l, const Line& prof) : k(car), tr(car.tr), line(l) {
	if (!tr.circuit) for (size_t i = 0; i < line.d.size(); i++) line.d.set(i, max(l.d[i], 1.75 - tr.width / 2 + (tr.ap.empty() ? 0 : .4 * clamp(1 - tr.ap[i] / 28, 0, 1)))); // and more room beside a parapet
	line.v = F32(tr.n);
	LineOpts o; if (tr.circuit) { o.grip = tr.name == "ring" ? .91 : .96; o.brake = tr.name == "ring" ? .72 : .78; speedProfile(tr, car.c, line, o); } else line.v = prof.v;
	push = line; push.v = F32(tr.n); LineOpts q; q.grip = tr.circuit ? tr.name == "ring" ? .97 : 1 : .82; q.brake = tr.circuit ? .88 : .72; speedProfile(tr, car.c, push, q); // how fast holding the gas may go
}
// Easy's reverse. The brake slows the car, stops it and, held on, backs it up: let go and it drives on. With its nose against something the car backs itself out, coming round to face down the road, as often as it takes
bool Easy::reverse(double dt, const Input& inp, double rel, Input& o) {
	const double v = k.speed(), hw = tr.width / 2; const bool ask = inp.brake > .3; held = ask && v < .6 && !way ? held + dt : 0; still = v < 1 && k.shiftT <= 0 && k.rev == (way > 0) ? still + dt : 0; nose = !way && k.rub > .3 && k.u < 3 && std::fabs(rel) > .25 ? nose + dt : 0; gone += v * dt;
	if (!way) { on = k.u > 0 ? on + k.u * dt : 0; if (on > 14 || (on > 5 && v > 7)) { tries = 0; mess = 0; } if (held > .45) way = 1; else if (!ask && (still > (mend > 0 ? 2 : .9) || nose > .5) && tries < 5) { way = 2; tries++; } if (way) gone = still = 0; }
	mess = tries ? mess + dt : 0; mend = way ? 3.5 : max(0, mend - dt); if (!way) return false;
	const double to = std::fabs(k.d) > hw + 1.5 ? clamp((along(tr, line.d, k.s) - k.d) * .07, -.7, .7) : 0, turn = rel - to; // out on the grass it turns to face the road
	if (way == 1 ? !ask : ask) { way = ask ? 1 : 0; } else if (way == 2 && ((gone > 2.4 && std::fabs(turn) < .22) || gone > 6 + 2 * tries || (still > 1.1 && gone > .3) || still > 2.2)) way = 0; // far enough, or something behind it too
	if (!way) { still = on = 0; return false; }
	const double e = (way == 1 ? 4.2 : 3.2) + k.u; o = Input(); o.assist = .7; o.back = true; o.steer = way == 1 && std::fabs(inp.steer) > .06 ? inp.steer * .8 : clamp(turn * 1.7, -1, 1) * (way == 1 ? .7 : 1);
	if (k.rev) { o.throttle = clamp(.22 + e * .35, 0, .75); o.brake = clamp(-e * .5 - .1, 0, 1); } else o.brake = 1; return true;
}
Input Easy::drive(double dt, const Input& inp, const Ahead* near) {
	const Track& t_ = tr; const Line& l = line; const double u = max(3, k.u); const CarSpec& c = k.c; const double D = along(t_, l.d, k.s), out = std::fabs(k.d - D); const bool busy = near && near->gap < 16;
	// flow builds while the car is kept near the line, and buys speed
	hot = clamp(hot + dt * (inp.throttle > .3 && !(inp.brake > .05) ? 2.2 : -2.8), 0, 1); const bool good = !k.off && (out < 1.9 || (busy && out < 4.5)); flow = clamp(flow + dt * (k.off ? -.5 : good ? .085 * clamp((busy ? 4.5 : 1.9) - out, 0, .8) / .8 : -.10 * clamp(out - 1.9, 0, 2)), 0, 1); t += dt; if (good) clean += dt;
	const double look = 7 + u * .55; double aim = along(t_, l.d, k.s + look) + (busy ? clamp(k.d - D, -3, 3) * .8 : 0); if (near && std::fabs(near->gap) < 8) aim = k.d > near->d ? max(aim, near->d + 2.2) : min(aim, near->d - 2.2); /* never into the car beside */ const Pt p = t_.point(k.s + look, clamp(aim, -t_.width / 2 + 1.2, t_.width / 2 - 1.2));
	const double bt = atan2(k.v, u), sw = min(1, std::fabs(k.slide) / .05), dir = k.yaw + bt * sw; // sliding, it is where the car goes that counts, not where it points
	const double dx = p.x - k.x, dz = p.z - k.z, S = sin(dir), Q = cos(dir), fwd = dx * S + dz * Q, left = dx * Q - dz * S, mu = c.mu * G; const bool lost = std::fabs(k.d) > t_.width / 2 + 2 || mend > 0; /* well off the road, or just out of a wall: then the car turns as tightly as it can, and does more of it by itself */ const double kq = (fwd < 0 ? sign(left) * .16 : clamp(2 * left / max(9, min(fwd * fwd + left * left, lost ? 170 : 1e9)), -.16, .16));
	// speed: what the line allows here, less if the car has to turn harder than that to get back to it
	const double pace = (t_.circuit ? .93 + .105 * flow : t_.name == "drag" ? .94 + .04 * flow : .93 + .13 * flow) + .04 * tow;
	auto V = [&](double s) { const double v = along(t_, l.v, s) * pace; return hot != 0 ? v + max(0, along(t_, push.v, s) - v) * hot : v; };
	const double need = fwd < 2 ? 7 : std::sqrt(mu / max(1e-4, std::fabs(kq) * .8)); double vt = min(min(V(k.s + u * .05), V(k.s + u * .25) + 1.5), max(7, need)); if (k.off) vt = min(vt, 17);
	if (near && near->lat < 1.75 && near->gap > 0) vt = min(vt, max(4, near->v + (near->gap - 7) * .7)); // tucked in behind: steer out to pass
	const double v1 = V(k.s + u * .35), v0 = V(k.s + u * .05), acc = (v1 * v1 - v0 * v0) / (2 * u * .3), e = vt - u; const bool wide = max(k.slip[0], k.slip[1]) > 1.05; const double lat = min(1, std::fabs(k.ay) / mu); double g = 0, b = 0;
	if (e > 3 || (e > -.3 && acc > -1.5)) g = clamp(.4 + e * .5 + acc * .12, 0, 1) * (lat > .9 ? .8 : 1); else { b = clamp((-acc * .95 - e * 2.4) / c.stop, 0, 1); if (e > -.6 && acc > -2.5) b *= .3; } if (wide) { g *= .3; if (u > 12) b = max(b, .10); }
	// the player's own pedals come first. Gas pushes to the car's limit, with the brakes still there for the bends; Brake slows, stops and holds; let go of both and the car carries on
	if (inp.throttle > .3 && e > .3) g = max(g, inp.throttle * (wide ? .4 : 1)); if (inp.brake > .05) { g = 0; b = max(b, inp.brake); }
	// a light hand on the wheel: it takes out wobble and leans into the bend, but will not take the bend for you, and lets go when you steer the other way
	// a held key asks for a bend a little tighter than the road's, not for full lock, so tapping left and right does not weave
	const double kmax = mu * 1.05 / max(25, u * u), dmax = min(.6, atan(c.wb * kmax) + c.apk * 1.25);
	auto W = [&](double q) { return (atan(c.wb * q) + .0021 * q * u * u) / dmax; };
	const double road = max(std::fabs(along(t_, l.k, k.s + 4)), std::fabs(along(t_, l.k, k.s + 4 + u * .4))), full = max(road * 1.55 + .004, min(lost ? .15 : .030, mu * .62 / (u * u))), want = clamp(W(kq) + (kq * u - k.r) * .04 / dmax, -1, 1); const bool agree = inp.steer * want >= 0 || std::fabs(inp.steer) < .08;
	// and more of it as the edge of the road comes near, for someone who is already steering away from it
	const double hw = t_.width / 2, soon = k.d + (k.v + u * sin(k.yaw - t_.at(k.s).h)) * .45, edge = clamp((std::fabs(soon) - hw + 1.25) / 1.3, 0, 1) * (want * soon < 0 && agree && std::fabs(inp.steer) > .08 ? 1 : 0); const double steer = clamp(W(inp.steer * full) * (1 - .45 * edge) + want * ((agree ? .40 : .15) + .45 * edge), -1, 1);
	// Power Drift: hold the gas and steer into a bend taken near the limit, and the tail steps out by as much as a fast driver would let it, about the angle where the rear tyres still give nearly all they have. It is a slide on power, never on the brakes: slowing for a bend, the front tyres need every bit of grip. It ends with the bend, with the gas, or when the edge comes near
	const double bend = along(t_, l.k, k.s + u * .3), go = drift && !k.off && u > 9 && inp.steer * bend > 0 ? clamp((std::fabs(bend) * u * u / mu - .25) / .25, 0, 1) * clamp((hot - .5) / .4, 0, 1) * clamp(1 - (k.brk - .15) / .3, 0, 1) * clamp((std::fabs(inp.steer) - .15) / .5, 0, 1) * clamp((hw - .7 - std::fabs(soon)) / .9, 0, 1) * (busy ? .5 : 1) : 0, to = -sign(bend) * go * c.apk * (t_.name == "ring" ? 1 : t_.circuit ? 1.6 : 1.3);
	k.slide += clamp(to - k.slide, -dt * ((to < k.slide) == (k.slide > 0) ? .7 : 1.2), dt * ((to > k.slide) == (k.slide < 0) ? .7 : 1.2)); if (std::fabs(k.slide) < .002 && go == 0) k.slide = 0;
	double rel = k.yaw - t_.h[k.i]; rel = atan2(sin(rel), cos(rel)); Input o; if (reverse(dt, inp, rel, o)) { k.slide = 0; stuck = std::fabs(rel) > 2.2 && way == 2 ? stuck + dt : 0; return o; }
	stuck = std::fabs(rel) > 2.2 || (tries >= 5 && still > .8 && !(inp.brake > .05)) || mess > 16 ? stuck + dt : 0; // facing back the way it came, or it cannot get itself out: the game puts it back on the road
	if (k.rev || k.u < -1) { g = 0; b = .9; } // it stops before it goes the other way
	if (nose > 0) g = min(g, .25); else if (lost) g = min(g, 1 - .75 * std::fabs(k.steer) / .6); // full gas with the wheels turned would swing the tail round
	o.throttle = g; o.brake = b; o.steer = lost && std::fabs(inp.steer) < .08 ? want : steer; o.assist = .7 + .3 * sw; return o;
}
Input lift(const Car& k, const Input& inp, const Line& prof) {
	if (inp.throttle > .06 || inp.brake > .06) return inp;
	Input o = inp; if (k.u < .6) { o.brake = .6; return o; } // holds still on a hill, and stops the car when it is backing up
	const Track& t = k.tr; const double u = k.u; double b = .38 + .4 * clamp((4 - u) / 3, 0, 1); // firmer at the end, or the idling engine keeps it creeping in a high gear
	for (double d = 12; d < u * u / 9 + 20; d += 8) { if (!t.closed && k.s + d > t.length) break; const double v = along(t, prof.v, k.s + d) * .97; if (v < u) b = max(b, (u * u - v * v) / (2 * max(6, d - u * .15)) / k.c.stop); }
	o.brake = min(1, b); return o;
}
}
