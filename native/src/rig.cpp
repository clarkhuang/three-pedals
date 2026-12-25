#include "rig.h"
using tp::clamp; static double lerp(double a, double b, double t) { return a + (b - a) * t; } static double hash(double n) { double x = tp::js::sin(n * 91.17) * 47453.5; return x - std::floor(x); }
static double wob(double t, double s) { return std::sin(t * 1.3 + s) * .5 + std::sin(t * 2.9 + s * 2.1) * .3 + std::sin(t * 6.1 + s * .7) * .2; }
static constexpr double VFOV = 56 * tp::PI / 180, PITCH = 17.4 * tp::PI / 180; // 1.x's cabin.js: how the cabin pictures were taken
void Rig::cut(const std::string& k, const Opts& op) { kind = k; o = op; t = 0; fresh = true; hasYaw = false; hasFix = false; inside = k == "driver" || k == "cabin"; }
// is the car in plain view from the roadside? Only over the road and its verges: past the barrier there are rails, fences and trees
bool Rig::sees(const tp::Track& tr, V3 from, V3 car, int hint) const {
	const V3 a = car + V3{ 0, .75, 0 }; const int n = std::max(3, (int)(len(a - from) / 4)); int at = hint;
	for (int i = 1; i < n; i++) { const V3 c = mix(a, from, i / (double)n); const tp::Near e = tr.nearest(c.x, c.z, at); at = e.i; const double hw = tr.width / 2, side = std::fabs(e.d); if (side > std::min(tr.wallAt(e.i, e.d > 0), hw + 6.) + .1) return false; if ((side < hw ? tr.point(e.s, e.d).y : tr.height(c.x, c.z)) > c.y - .05) return false; }
	return true;
}
// while driving, the tripod goes where it will see the most of the car on its way past
void Rig::stand(const View& st, const tp::Track& tr, double sp) {
	const double hw = tr.width / 2, ahead = q("ahead", clamp(sp * 2.4, 24, 95)); double best = -1;
	for (const double k : { 1., .75, .5, .3 }) for (const int sd : { 1, -1 }) {
		const double s = tr.wrapS(st.s + ahead * k); const int i = tr.wrap((int)(s / tr.step)); const tp::Pt c = tr.point(s, sd * (hw + std::min(2.2, tr.wallAt(i, sd > 0) - hw - .7))); const V3 f{ c.x, std::max(c.y, tr.height(c.x, c.z)) + .9 + hash(std::floor(s)) * 1.2, c.z };
		double v = hash(std::floor(s) + sd) * .5; for (int j = 0; j <= 10; j++) { const double z = tr.wrapS(st.s + ahead * k * j * .2); const tp::Pt p = tr.point(z, clamp(st.d, -hw, hw)); if (sees(tr, f, { p.x, p.y, p.z }, tr.wrap((int)(z / tr.step)))) v += j < 6 ? 1.5 : 1; else if (!j) v -= 3; } v *= .7 + .3 * k; // the car should be in the picture at once
		if (v > best) { best = v; fix = f; }
	}
	hasFix = true; lost = held = 0;
}
bool Rig::update(double dt, const View& st, const std::vector<View>& all, const tp::Track& tr, double W, double H, double time, const float* f) {
	t += dt; const double h = st.yaw, sp = st.speed, k = 1 - std::exp(-dt * 9), sk = shake; const V3 F{ std::sin(h), 0, std::cos(h) }, L{ std::cos(h), 0, -std::sin(h) }, at{ st.x, st.y, st.z }; bool now = fresh; double fv1 = q("fov", 45), roll = 0, a1 = 0, f1 = 8; V3 P, T;
	auto off = [&](double x, double u, double z) { return at + L * x + F * z + V3{ 0, u + z * st.pitchG * (std::fabs(z) < 12 ? 1 : .6), 0 }; };
	const double go = h + clamp(st.skid, -.6, .6) * .8; // it follows where the car goes, so a slide is seen from behind as one
	yaw = hasYaw ? yaw + std::atan2(std::sin(go - yaw), std::cos(go - yaw)) * (1 - std::exp(-dt * q("lag", 5.5))) : h; hasYaw = true; const V3 yF{ std::sin(yaw), 0, std::cos(yaw) }, yL{ std::cos(yaw), 0, -std::sin(yaw) };
	auto beh = [&](double d, double u, double s = 0) { return at - yF * d + yL * s + V3{ 0, u - d * st.pitchG * .8, 0 }; }; shiftX = shiftY = 0; back += ((st.gear < 0) - back) * (1 - std::exp(-dt * 3));
	if (inside) {
		const Quat car = about(1, h) * about(0, -std::atan(st.pitchG)) * about(2, std::atan(st.bankG)), body = about(0, st.pitch) * about(2, st.roll), look = about(1, tp::PI) * about(0, -PITCH + sk * .0012 * wob(time * 9, 1) * clamp(sp / 40, 0, 1)), all3 = car * body * look;
		pos = p = at + car.turn(body.turn({ .36, 1.13, -.22 }) + V3{ 0, st.heave, 0 }); fwd = all3.turn({ 0, 0, -1 }); up = all3.turn({ 0, 1, 0 }); l = pos + fwd; near = .25; fov = 2 * std::atan(std::tan(VFOV / 2) * f[3] / 1080); shiftX = -(f[0] + f[2] / 2 - 960) * 2 / f[2]; shiftY = (f[1] + f[3] / 2 - 540) * 2 / f[3]; ap = 0; vel = F * sp; fresh = false; return now;
	}
	const double narrow = W / H < 1 ? 1.35 : 1;
	if (kind == "chase") { P = beh(q("d", 6.3) + sp * .014 + back * 2.6, q("h", 2.02) + back * 1.5, q("s", 0) + st.steer * -2 * (1 - back)); T = off(0, 1.02 - back * .5, 3.2 - back * 4.4); /* in reverse it stands back and looks down at the ground the car is backing over */ /* high enough to see the painted line over the roof */ fv1 = 47 + sp * .20; if (W < H) T.y += .55; } // upright phones carry the rev counter where the car would be
	else if (kind == "low") { P = beh(4.9 + sp * .012, .52, q("s", 1)); T = off(-.2, .72, 2.5); fv1 = 42 + sp * .22; }
	else if (kind == "at") { P = off(q("x", 0), q("y", 1), q("z", 5)); T = off(q("tx", 0), q("ty", .6), q("tz", 0)); fv1 = q("fov", 40); }
	else if (kind == "hood") { P = off(0, 1.02, 1.02); T = off(0, .72, 14); fv1 = 58 + sp * .12; }
	else if (kind == "wheel") { double sd = q("sd", 1); P = off(sd * 1.62, .50, -2.75); T = off(sd * .98, .46, .4); fv1 = 46; a1 = .006; f1 = 1.9; }
	else if (kind == "rearwheel") { double sd = q("sd", -1); P = off(sd * 1.66, .46, 2.75); T = off(sd * .98, .46, -.4); fv1 = 46; a1 = .006; f1 = 1.9; }
	else if (kind == "front") { double d = q("d", 6.2) + std::sin(t * .35) * .6; P = off(q("s", .9) * (1 + t * .06), q("h", .62), d); T = off(0, .62, 0); fv1 = q("fov", 38); a1 = .008; f1 = d; }
	else if (kind == "nose") { P = off(0, .52, 2.35); T = off(0, .55, 16); fv1 = 56 + sp * .10; }
	else if (kind == "tail") { P = off(q("s", .3), 1.12, -2.45); T = off(0, .55, -15); fv1 = q("fov", 44); }
	else if (kind == "side") { double sd = q("sd", 1), d = q("d", 5); P = off(sd * d, q("h", .95), lerp(q("f0", 1.6), q("f1", -1.2), clamp(t / q("dur", 6), 0, 1))); T = off(0, .60, q("lf", .1)); fv1 = q("fov", 42); a1 = .005; f1 = d; }
	else if (kind == "three") { V3 c; for (const View& v : all) c = c + V3{ v.x, v.y, v.z }; c = c * (1. / all.size()); double a = h + q("a0", .5) + t * q("w", .06), d = q("d", 13); P = c + V3{ std::sin(a) * d, q("h", 3.2), std::cos(a) * d }; T = c + V3{ 0, .5, 0 }; fv1 = q("fov", 42); }
	else if (kind == "orbit") { double d = q("d", 6.4) * narrow, a = h + q("a0", 2.4) + t * q("w", .42); fv1 = q("fov", 38);
		if (has("wide")) { // start screen and podium: stand far enough back for `wide` by `high` metres to fit between the panels, and look past them
			const double tg = 2 * std::tan(fv1 * tp::PI / 360); d = std::max({ q("d", 6), q("wide", 5) / (tg * W / H * free.w * .94), q("high", 1.7) / (tg * free.h * .9) }); shiftX = (free.x + free.w / 2) * 2 - 1; shiftY = 1 - (free.y + free.h / 2) * 2; }
		P = at + V3{ std::sin(a) * d, q("h", 1.35) + .5 * std::sin(t * .4) * (has("wide") ? .3 : 1), std::cos(a) * d }; T = off(0, .58, 0); a1 = .006; f1 = d; }
	else if (kind == "drone") { double d = q("d", 17); P = beh(d, q("h", 9) + t * q("up", .25), q("s", 4) + std::sin(t * .3) * 2); T = off(0, 0, 9); fv1 = q("fov", 48); roll = st.steer * .25; }
	else if (kind == "car") { // from another car on the same road, ahead (d) or behind (-d): it follows the road and not the car, so the car dives, leans and slides in the picture
		const double e = clamp(t / q("dur", 6), 0, 1), d = q("d", 7) + std::sin(t * .5) * .5, hw = tr.width / 2 - .5; double side = clamp(st.d + lerp(q("s0", 1.6), q("s1", .4), e), -hw, hw); for (double j : { -4., -2., 0., 2., 4. }) { const tp::Pt c = tr.point(tr.wrapS(st.s + d + j), side); P = P + V3{ c.x, c.y, c.z } * .2; }
		P.y += q("h", .72) + wob(time * 2, 3) * .02 * sk; T = off(0, .56, d > 0 ? .3 : -.2) + V3{ 0, wob(time * 2.4, 7) * .03 * sk, 0 }; fv1 = q("fov", 40); a1 = .006; f1 = std::fabs(d); }
	else if (kind == "heli") { double a = h + q("a0", 2.6) + t * q("w", .05), d = q("d", 55); P = at + V3{ std::sin(a) * d, q("h", 34), std::cos(a) * d }; T = off(0, 0, 4); fv1 = q("fov", 30); }
	else if (kind == "top") { bool ac = has("across") && W > H; P = ac ? off(-2, q("h", 26), 0) : off(0, q("h", 26), -1.5); T = ac ? off(.6, 0, 0) : off(0, 0, 2.5); fv1 = q("fov", 38); }
	else if (kind == "lead") { P = off(q("s", .1), q("h", 1.15), q("d", 9.5)); T = off(0, .6, -2); fv1 = q("fov", 34); a1 = .006; f1 = 9.5; }
	else { // a tripod by the road, panning and pulling focus as the car goes by
		const bool own = kind == "track" && !has("dur") && !has("zoom"); held += dt; lost = own && hasFix && !sees(tr, fix, at, tr.wrap((int)(st.s / tr.step))) ? lost + dt : 0; // the film sets its own; those stay put
		if (own && (!hasFix || (len(fix - at) > q("far", 130) && !has("once")) || (lost > .3 && held > 1.2))) { stand(st, tr, sp); now = true; }
		else if (!hasFix) {
			const double s = has("fs") ? q("fs", 0) : tr.wrapS(st.s + q("ahead", clamp(sp * 2.4, 24, 95))); double sd = hash(std::floor(s)) > .5 ? 1 : -1; if (has("sd")) sd = q("sd", 1); else if (has("fs")) { double e = 0; for (double g : { -60, -40, -20, 0 }) e += tr.at(s + g).k; sd = e ? -tp::sign(e) : 1; }
			const tp::Pt c = tr.point(s, sd * (tr.width / 2 + q("off", std::min(2.2, (tr.look.hasWall ? tr.look.wall : 4.2) - .7)))); fix = { c.x, std::max(c.y, tr.height(c.x, c.z)) + q("h", .75 + hash(std::floor(s)) * 1.3), c.z }; hasFix = now = true;
		}
		P = fix; T = off(0, .55, 0); const double d = len(P - T); fv1 = clamp(2 * std::atan(3.1 / d) * 57.3 * q("zoom", 1), q("min", 9), 58); a1 = d > 9 ? .012 : .005; f1 = d;
	}
	const tp::Near n = tr.nearest(P.x, P.z); double gy = tr.height(P.x, P.z) + .32; if (std::fabs(n.d) < tr.width / 2 + 1) gy = std::max(gy, tr.point(n.s, n.d).y + .26); P.y = std::max(P.y, gy);
	const double s2 = sk * clamp(sp / 60, 0, 1) * (kind == "track" ? .25 : 1); T.x += wob(time * 3, 1) * .035 * s2; T.y += wob(time * 3.7, 4) * .035 * s2; if (kind == "wheel" || kind == "rearwheel" || kind == "hood") P.y += wob(time * 9, 2) * .006 * s2;
	if (now || len(p - P) > 30) { p = P; l = T; if (!fresh && kind != "track") now = true; } else { p = mix(p, P, kind == "chase" || kind == "low" ? 1 - std::exp(-dt * 26) : 1); l = mix(l, T, kind == "track" ? std::min(1., k * 1.4) : 1); }
	if (dt > 0) vel = now ? V3{} : (p - pos) * (1 / std::max(dt, 1e-3)); pos = p; fwd = norm(l - p); const V3 R = std::fabs(fwd.y) > .9999 ? L * -1 : norm(cross(fwd, { 0, 1, 0 })); up = cross(R, fwd); if (roll) up = up * std::cos(roll) - R * std::sin(roll);
	near = .12; fv = now || !fv ? fv1 : lerp(fv, fv1, 1 - std::exp(-dt * 7)); fov = (W / H < 1 && !has("wide") ? std::min(80., fv * 1.35) : fv) * tp::PI / 180; ap = a1; fo = f1; fresh = false; return now;
}
