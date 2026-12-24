// Four-wheel vehicle model: combined-slip tyres, a sprung body (stance.cpp), aero, turbo lag, clutch and a six-speed.
#include "physics.h"
#include "../src/json.h"
#include <algorithm>
#include <cstdio>
#pragma clang fp contract(off)
namespace tp {
using js::sin; using js::cos; using js::tan; using js::atan; using js::atan2; using js::exp; using js::hypot;
namespace {
constexpr double G = 9.81, RHO = 1.2;
inline double MF(double r) { return sin(1.5 * atan(1.73 * r)); }
constexpr double LOOSE = 1.0; // the clutch's hold that keeps tyres already spinning just so
constexpr double LOADED = .09, PULL = 1.03; // a tyre carrying twice its share grips this much less than twice as well, and it holds a little better along the car than across it
constexpr double MIX = .2; // side grip the driven tyres give up while they also pull or brake hard, beyond the friction circle, and only in Power Drift, which is a trick of Easy's: everywhere else a slide comes from the tyres alone
}
bool Cars::load(const std::string& path) {
	std::string t; if (FILE* f = fopen(path.c_str(), "rb")) { char b[65536]; size_t n; while ((n = fread(b, 1, sizeof b, f)) > 0) t.append(b, n); fclose(f); }
	const Json j = Json::parse(t); if (j.type != Json::Obj) return false; all.clear(); grip.clear(); ref.clear();
	for (const Json& id : j["order"].a) {
		const Json& q = j["cars"][id.s.c_str()]; CarSpec c; c.id = id.s; c.name = q["name"].s; c.turbo = q["turbo"].n != 0; c.wing = q["wing"].n != 0;
#define F(k) c.k = q[#k].n;
		F(mass) F(wdf) F(wb) F(tf) F(tr) F(h) F(final) F(lag) F(Rf) F(Rr) F(mu) F(apk) F(gf) F(gr) F(cda) F(clf) F(clr) F(brake) F(stop) F(bias) F(shift) F(inertia) F(Ie) F(eff) F(launch) F(lsd) F(lockOn) F(lockOff) F(redline) F(idle)
		F(kf) F(kr) F(bf) F(br) F(rcf) F(rcr) F(dive) F(lift) F(squat) F(damp) F(ix) F(iy)
#undef F
		for (int i = 0; i < 6; i++) c.ratios[i] = q["ratios"][i].n;
		for (const Json& p : q["torque"].a) c.torque.push_back({ p[0].n, p[1].n });
		all.push_back(c);
	}
	for (const auto& [k, v] : j["grip"].o) grip[k] = v.n; for (const auto& [k, v] : j["ref"].o) ref[k] = v.n;
	return true;
}
const CarSpec* Cars::get(const std::string& id) const { for (const CarSpec& c : all) if (c.id == id) return &c; return nullptr; }
double torqueAt(const CarSpec& car, double rpm) {
	const auto& c = car.torque;
	if (rpm <= c[0].first) return c[0].second * max(0, rpm / c[0].first);
	for (size_t i = 1; i < c.size(); i++) if (rpm <= c[i].first) { const auto [a, p] = c[i - 1]; const auto [b, q] = c[i]; return p + (q - p) * (rpm - a) / (b - a); }
	return 0;
}
Car::Car(const CarSpec& spec, const Track& track) : c(spec), tr(track), a(spec.wb * (1 - spec.wdf)), b(spec.wb * spec.wdf), rpm(spec.idle) {}
void Car::place(double s_, double d_, double v_) {
	slide = 0;
	const Pt p = tr.point(s_, d_); x = p.x; z = p.z; hasOk = false; y = p.y; yaw = p.h; u = v_; v = r = vy = 0; hint = -1; dist = s_; s = s_; d = d_; lap = 0;
	rev = false; held = 0; w[0] = w[1] = v_ / c.Rf; w[2] = w[3] = v_ / c.Rr; gear = 1; shiftT = 0; clutch = 1;
	while (gear < 6 && rpmFor(gear, v_) > c.redline * 0.72) gear++;
	shiftTo = gear; rpm = max(c.idle, rpmFor(gear, v_)); body.rest(); _fx[0] = _fx[1] = _fy[0] = _fy[1] = 0; thr = brk = steer = 0; hasGy = false; _vg = 0; boost = 0;
}
void Car::reset(double s_, double d_) { const double L = tr.length; int lp = lap; const double dd = dist; double ds = s_ - s; if (tr.closed) { if (ds > L / 2) { ds -= L; lp--; } if (ds < -L / 2) { ds += L; lp++; } } place(s_, d_); lap = lp; dist = dd + ds; }
void Car::stage() { rpm = c.launch; boost = c.turbo ? 0.85 : 1; thr = 1; }
void Car::shift(int dd) {
	if (rev) return; const int g = std::clamp(shiftTo + dd, 1, 6); if (g == shiftTo || (shiftT > 0 && shiftT > c.shift * 0.45)) return;
	if (dd < 0 && rpmFor(g, max(0, u)) > c.redline * 1.02) return;
	shiftTo = g; shiftT = c.shift * (dd < 0 ? 0.92 : 1); shiftN++; up = dd > 0;
}
void Car::step(double dt, const Input& in) {
	// reverse: hold the brake once stopped. The pedals then swap, so the brake backs up and the gas stops the car and drives off forwards
	Input inp = in;
	if (rev) { if (!inp.reverse || (inp.throttle > 0.05 && u > -0.6)) rev = false; } else { held = inp.reverse && inp.brake > 0.3 && inp.throttle < 0.05 && speed() < 0.6 ? held + dt : 0; if (held > 0.35) { rev = true; held = 0; gear = shiftTo = 1; shiftT = 0; } }
	if (rev) { inp.throttle = in.brake; inp.brake = in.throttle; }
	const double n = max(1, std::ceil(dt * 480)), h = min(dt, 0.05) / n; hit *= exp(-dt * 5); rub *= exp(-dt * 9);
	for (int q = 0; q < (int)n; q++) sub(h, inp);
	const Near q = near(); hint = q.i; double ds = q.s - s; const double L = tr.length;
	if (tr.closed) { if (ds < -L / 2) { ds += L; lap++; } if (ds > L / 2) { ds -= L; lap--; } } dist += ds; s = q.s; d = q.d; i = q.i;
	if (autoShift && !rev && shiftT <= 0) autobox();
}
// the stretch of track we are on. Out on the run-off another stretch can be nearer: take it, unless a wall stands between us and it
Near Car::near() const {
	const Near q = tr.nearest(x, z, hint); if (hint < 0 || q.i == hint) return q; int di = std::abs(q.i - hint); if (tr.closed) di = std::min(di, tr.n - di); if (di <= 12) return q;
	return (tr.mapped() ? tr.walled(x, z, tr.x[q.i], tr.z[q.i]) : std::fabs(q.d) > tr.wallAt(q.i, q.d > 0) - 0.95) ? tr.nearest(x, z, hint, 1e9) : q;
}
// The body is three round bumpers in a row, nose, middle and tail, which come to 4.5 m by 1.86. lx: which one, ahead of the centre of mass. n points out of what was hit, deep is how far in it is
constexpr double BUMP[3] = { 1.55, .25, -1.10 }, WIDE = .93;
// what each thing does to the car: how much of the speed into it comes back, and how hard it holds on to what slides along it. Concrete and steel are smooth, tyres and bark are not
constexpr double BACK[] = { .16, .10, .28, .08, .12, .22 }, HOLD[] = { .32, .30, .65, .5, .4, .32 };
void Car::strike(double lx, double nx, double nz, double deep, int kind) {
	const double S = sin(yaw), C = cos(yaw), nf = nx * S + nz * C, nl = nx * C - nz * S; x += nx * deep; z += nz * deep; rub = 1; struck = kind; if (std::fabs(nl) > .2) hitSide = -sign(nl);
	const double px = lx - nf * WIDE, py = -nl * WIDE, vf = u - r * py, vl = v + r * px, vn = vf * nf + vl * nl; if (vn >= 0) return; hit = max(hit, -vn);
	// one blow at the point that touches: it stops that point, turns the car, and drags it back along the wall. The wings fold, which takes the sting out of the turning
	const double m = c.mass, I = c.inertia * 2.2, rn = px * nl - py * nf, rt = px * nf + py * nl, J = -(1 + BACK[kind]) * vn / (1 / m + rn * rn / I), Jt = clamp((vf * nl - vl * nf) / (1 / m + rt * rt / I), -HOLD[kind] * J, HOLD[kind] * J);
	u += (J * nf - Jt * nl) / m; v += (J * nl + Jt * nf) / m; r += (J * rn + Jt * rt) / I;
	if (tr.land()) { _vg = pitchG * u + bankG * v; vy = min(vy, _vg); } // the wall stops the climb up a bank as well
}
void Car::collide(const Near& nd, double rel, double x0, double z0) {
	const double S = sin(yaw), C = cos(yaw), edge = tr.mapped() ? 60 : tr.wallAt(nd.i, nd.d > 0), h = yaw - rel; // past the last thing on the map, 60 m out, there is nothing more to drive on
	if (std::fabs(nd.d) > edge + 1.05 && hasOk) { hit = max(hit, hypot(u, v)); x = okx; z = okz; u *= -0.25; v *= -0.25; r *= 0.5; return; } // the end of a parapet, or a limit that comes in all at once
	for (const double lx : BUMP) { const double d = nd.d + lx * sin(rel), in = std::fabs(d) - (edge - .95); if (in > 0) strike(lx, -cos(h) * sign(d), sin(h) * sign(d), tr.mapped() ? min(in, .04) : in, VERGE); } // (that far out the road beside us can change at a stroke: ease the car back)
	const std::vector<int>& L = tr.around(x, z); if (!L.empty()) for (int go = 0; go < 3; go++) { bool free = true;
		for (const int i : L) { const Solid& q = tr.solid[i]; const double dx = q.bx - q.ax, dz = q.bz - q.az, l = dx * dx + dz * dz; if ((int)q.kind != TREE && l < 1e-6) continue;
			for (const double lx : BUMP) { const double px = x + S * lx, pz = z + C * lx, t = l > 0 ? clamp(((px - q.ax) * dx + (pz - q.az) * dz) / l, 0, 1) : 0; double nx = px - q.ax - dx * t, nz = pz - q.az - dz * t; const double D = hypot(nx, nz), R = WIDE + q.r; if (D >= R || D < 1e-9) continue; nx /= D; nz /= D;
				const bool past = t > 0 && t < 1 && nx * (x - q.ax) + nz * (z - q.az) < 0; free = false; strike(lx, past ? -nx : nx, past ? -nz : nz, past ? R + D : R - D, (int)q.kind); } } // past: that bumper is through already, so back to the side the car is on
		if (free) break; }
	if (tr.mapped() && hasOk && tr.walled(x0, z0, x, z)) { x = x0; z = z0; }
}
int Car::letting() const {
	if (speed() < 9 || u < 0) return 0; const double beta = atan2(v, u), f = (std::fabs(alpha[0]) + std::fabs(alpha[1])) / 2 / c.apk, b = (std::fabs(alpha[2]) + std::fabs(alpha[3])) / 2 / (c.apk * .86);
	return b > 1.05 && beta * r < 0 && std::fabs(beta) > .06 ? 2 : f > 1.05 && f > b + .15 && std::fabs(ay) > .4 * G ? 1 : 0;
}
void Car::autobox() {
	const double uu = max(0, u), rr = rpmFor(gear, uu), ld = thr;
	const double upAt = ld > 0.75 ? c.redline * 0.985 : ld > 0.3 ? c.redline * (0.55 + 0.4 * ld) : c.redline * 0.5;
	if (rr > upAt && gear < 6 && brk < 0.15 && std::fabs(ay) < c.mu * G * 0.93) shift(1);
	else if (gear > 1) {
		const double rd = rpmFor(gear - 1, uu), want = brk > 0.25 ? c.redline * 0.84 : ld > 0.8 ? c.redline * 0.80 : c.redline * 0.36;
		if (rd < want) shift(-1);
	}
}
void Car::sub(double h, const Input& inp) {
	const double m = c.mass, u = this->u, v = this->v, r = this->r, au = max(std::fabs(u), 2.5);
	const double kt = 1 - exp(-h * 14); thr += (inp.throttle - thr) * kt; brk += (inp.brake - brk) * (1 - exp(-h * 16));
	// steering: rack limited to a little past peak front slip so keyboard inputs stay catchable
	const double kmax = c.mu * G * 1.05 / max(25, u * u), dmax = inp.raw ? 0.6 : min(0.6, atan(c.wb * kmax) + c.apk * (.35 + .9 * min(1, psm / .35))); // with no stability control behind it a full key asks for just past what the front tyres can use: still enough to plough on or to spin, without throwing the car from side to side
	// the front wheels follow the slide by themselves, as castor makes them do (assist: how much of it). With the help turned down there is also lock enough left to steer against a bigger one
	const double as = inp.assist, bt = atan2(v, au), dm = dmax + (psm < 1 && inp.steer * bt > 0 && u > 4 ? max(0, min(std::fabs(bt), 0.6) - 0.05) * (1 - as) : 0), want = inp.raw ? inp.steer : inp.steer * dm + clamp(bt * as * (u > 4 ? 1 : 0), -0.6, 0.6);
	steer += clamp(want - steer, -h * (inp.raw ? 5 : 2.6), h * (inp.raw ? 5 : 2.6));
	const double ve = std::fabs(u); rs = steer * (ve < 14 ? -0.13 : ve > 22 ? 0.055 : -0.13 + (ve - 14) / 8 * 0.185);
	// ground under the car
	const double x0 = x, z0 = z;
	const Near nd = near(); hint = nd.i; const Pt p = tr.at(nd.s); double gy = p.y + tr.cross(nd.s, nd.d, p.bank);
	const double hw = tr.width / 2; const bool isOff = std::fabs(nd.d) > hw + 0.35; off = isOff; const double mus = (isOff ? (tr.land() && tr.paved(x, z) ? tr.look.grip : 0.5) : 1) * inp.grip;
	const double rel = yaw - p.h, bs = (tr.cross(nd.s, nd.d + 0.8, p.bank) - tr.cross(nd.s, nd.d - 0.8, p.bank)) / 1.6; // slope to the left
	double gf = p.g * cos(rel) + bs * sin(rel), gl = -p.g * sin(rel) + bs * cos(rel);
	// wide run-off at the real circuits: past the edge the road's own slope stops meaning anything, so hand over to the drawn ground within 2 m
	if (tr.land() && std::fabs(nd.d) > hw) { const double e = 1.5, k = min(1, (std::fabs(nd.d) - hw) / 2), S = sin(yaw) * e, C = cos(yaw) * e, X = x, Z = z; gy += (tr.height(X, Z) - gy) * k; gf += ((tr.height(X + S, Z + C) - tr.height(X - S, Z - C)) / (2 * e) - gf) * k; gl += ((tr.height(X + C, Z - S) - tr.height(X - C, Z + S)) / (2 * e) - gl) * k; }
	pitchG = gf; bankG = gl;
	// the body on its springs. The surface can fall away under it over crests (Flugplatz, Pflanzgarten), and a banked bend presses it down (the Karussell)
	_vg = _vg + ((gy - (hasGy ? _gy : gy)) / h - _vg) * min(1, h * 45); const double vg = clamp(_vg, -12, 12); _gy = gy; hasGy = true; const double pen = gy - y, q = 0.5 * RHO * u * u, down[2] = { q * c.clf, q * c.clr };
	double* W = load; const double N = pen > -.2 ? body.step(c, h, y - gy, vy - vg, _fx, _fy, down, gf, gl, r) : 0; for (int i = 0; i < 4; i++) W[i] = pen > -.2 ? body.W[i] : 0;
	const double lean = N > 100 ? m * u * r * -clamp(gl, -.7, .7) / std::sqrt(1 + gl * gl) : 0; vy += ((N - down[0] - down[1] - max(-.3 * m * G, lean)) / m - G) * h;
	y += vy * h; if (y < gy - 0.10) { y = gy - 0.10; vy = max(vy, vg); } if (std::fabs(pen) > 3) { y = gy; vy = 0; } heave = min(y - gy, .06); air = N < 100 ? air + h : 0;
	// drivetrain
	const double gr = c.ratios[gear - 1] * c.final * (rev ? -1 : 1), wr = (w[2] + w[3]) / 2; double th = thr * (rev ? 0.8 * clamp(u + 6, 0, 1) * clamp((4300 - rpm) / 900, 0, 1) : 1); blip = 0;
	if (shiftT > 0) {
		const double T = c.shift, k = 1 - shiftT / T; shiftT -= h; clutch = k < 0.2 ? 1 - k * 5 : k > 0.72 ? clamp((k - 0.72) / 0.24, 0, 1) : 0;
		if (k > 0.45 && gear != shiftTo) gear = shiftTo;
		const double goal = clamp(rpmFor(shiftTo, max(u, 0)), c.idle, c.redline); th = up ? th * (k < 0.08 ? 1 : k > 0.85 ? 0.8 : 0) : 0;
		if (clutch < 0.5) { if (!up && rpm < goal) { rpm += (goal * 1.02 - rpm) * min(1, h * 26); blip = 1; } else if (up && k > 0.3) rpm += (goal - rpm) * min(1, h * 9); }
		if (shiftT <= 0) { shiftT = 0; clutch = 1; }
	} else clutch = 1;
	{ const double f = hasRf ? rf : rpm; rf = f + (rpm - f) * min(1, h * 80); hasRf = true; } if (rf > c.redline) lim = 0.045; if (lim > 0) { lim -= h; th = 0; }
	// traction control: trims throttle when the rears run past peak slip
	const double sw = min(1, std::fabs(slide) / .05), mix = MIX * sw;
	const double kr = max(slip[2], slip[3]); if (psm > 0 && inp.throttle > 0 && u > 4) { const double lm = (psm > 0.5 ? 1.0 : 1.7) + std::fabs(slide) / c.apk * 1.4 + keen * 1.25 / (0.085 * max(u, 2.5)), goal = clamp(1.05 - (kr - lm) * 0.55, 0.1, 1); tc = tc + (goal - tc) * min(1, h * 60); th *= tc; } else tc = 1;
	const double na = torqueAt(c, rpm), base = c.turbo ? 0.52 : 1, wantB = thr * clamp((rpm - 1200) / 1400, 0, 1);
	boost += (wantB - boost) * (1 - exp(-h / (wantB > boost ? c.lag * (1 + 1500 / max(1500, rpm)) * 0.7 : 0.15)));
	const double drag = c.turbo ? 20 + rpm * .0088 : 22 + rpm * .0112; /* off the gas the engine is a pump and a brake: about 65 Nm at 5,000 rpm, 100 in the GT3 at 7,000 */ double Te = na * th * (base + (1 - base) * boost) - drag * (1 - th) * (rpm > c.idle ? 1 : 0);
	if (rpm < c.idle) Te += (c.idle - rpm) * 0.6; torque = Te;
	const double we = rpm / 9.549, wg = wr * gr, dw = we - wg; double Td = 0, Ieq = 0;
	const bool slipping = clutch < 0.98 || wg * 9.549 < c.idle * 1.25 /* in any gear: a wall can stop the car in third */ || std::fabs(dw) > 22;
	if (slipping) {
		/* on grass, and in reverse, let the clutch bite harder so the car can free itself */ const bool launch = gear == 1 && th > 0.1 && wg * 9.549 < c.launch;
		// flat to the floor from rest the clutch is dropped once the revs are up, not fed in: the tyres break loose, spin a while, and are caught again, by stability control or by the car's own speed. keen: how fast they are let spin, m/s
		if (!launch || thr < 0.85 || isOff) drop = false; else if (u < 3 && rpm > c.launch * 0.88) drop = true;
		keen = drop ? (psm > 0.5 ? 2.6 : psm > 0 ? 3.8 : 5) * clamp(1 - u / (psm > 0.5 ? 6 : 9), 0, 1) : 0;
		const double spun = (skid[2] + skid[3]) / 2, bite = keen <= 0 ? 0.78 + 0.05 * clamp(u, 0, 4) : max(slip[2], slip[3]) > 1.3 ? clamp(LOOSE + (keen - spun) * 0.2, 0.6, 1.9) : 1.9;
		const double trac = c.mu * mus * (W[2] + W[3]) * c.Rr / (std::fabs(gr) * c.eff) * (rev || isOff ? 1.6 * (0.78 + 0.05 * clamp(u, 0, 4)) : bite), cap = rev ? min(trac, max(0, Te) * clamp((rpm - 700) / 1200, 0.25, 0.98) + max(0, rpm - 1900) * 0.3) : keen > 0 ? min(trac, max(0, Te) + max(0, rpm - c.launch * 0.55) * 1.2) /* the flywheel's own energy goes into it */ : launch ? min(trac, max(0, Te) * 0.98 + clamp((rpm - c.launch * (0.35 + 0.65 * th)) * 0.45, -Te, 420)) : gear > 1 && shiftT <= 0 && wg * 9.549 < c.idle * 1.25 ? min(trac, max(0, Te) * 0.98 + clamp((rpm - c.idle * 1.8) * 0.45, -Te, 420)) : 620;
		Td = sign(dw) * max(0, cap) * clutch * min(1, std::fabs(dw) / 6); if (th < 0.05 && (gear == 1 ? std::fabs(u) < 5 : wg * 9.549 < c.idle * 1.25)) Td = 0;
		const bool lk = shiftT > 0 && clutch < 0.05; if (!(lk && (blip != 0 || up))) rpm = clamp((we + (Te - Td) / c.Ie * h) * 9.549, 300, c.redline * 1.03);
	} else { keen = 0; drop = false; Td = Te; Ieq = c.Ie * gr * gr / 2; rpm = wg * 9.549; }
	const double Tw = Td * gr * (Td > 0 ? c.eff : 1 / c.eff) / 2, lsd = clamp((w[2] - w[3]) * 55, -c.lsd, c.lsd) + (std::fabs(w[2] - w[3]) > .5 ? sign(w[2] - w[3]) * std::fabs(Tw) * (Tw > 0 ? c.lockOn : c.lockOff) : 0);
	// tyres
	double Fx = 0, Fy = 0, Mz = 0, ex[2] = {}, ey[2] = {}; const double yb = brk * c.stop * m, st = steer, rsn = rs;
	for (int q_ = 0; q_ < 4; q_++) {
		const bool front = q_ < 2, left = q_ % 2 == 0; const double lx = front ? a : -b, ly = (left ? 0.5 : -0.5) * (front ? c.tf : c.tr), R = front ? c.Rf : c.Rr, dl = front ? st : rsn;
		const double vx = u - r * ly, vyy = v + r * lx, cs = cos(dl), sn = sin(dl), wx = vx * cs + vyy * sn, wy = -vx * sn + vyy * cs, den = max(std::fabs(wx), 2.5);
		const double ta = atan2(wy, den); alpha[q_] += (ta - alpha[q_]) * min(1, h * den / (front ? 0.26 : 0.32));
		const double kap = (w[q_] * R - wx) / den, sx = kap / 0.085, sy = alpha[q_] / (front ? c.apk : c.apk * 0.86), rh = hypot(sx, sy) + 1e-6;
		const double Fz = W[q_], rest = m * G * (front ? c.wdf : 1 - c.wdf) / 2, mu = c.mu * mus * (front ? c.gf : c.gr) * clamp(1 - LOADED * (Fz / rest - 1), .7, 1.12), F = mu * Fz * MF(rh);
		const double fx = F * PULL * sx / rh, fy = -F * sy / rh * (front ? 1 : 1 - mix * min(1, std::fabs(sx))); slip[q_] = std::fabs(rh); drive[q_] = sx; skid[q_] = hypot(w[q_] * R - wx, wy);
		const double bias = front ? c.bias : 1 - c.bias; double Tb = yb * bias * R / 2; if (std::fabs(sx) > 1.0 && sx < 0) Tb *= clamp(1.9 - std::fabs(sx), 0.15, 1); // ABS
		const double I = 1.35 + (front ? 0 : Ieq), T = front ? 0 : Tw + (left ? -lsd : lsd), dF = mu * Fz * 2.6 / 0.085 * R / den * (rh > 1.2 ? 0.2 : 1);
		double nw = w[q_] + h * (T - fx * R) / (I + h * R * dF); const double db = h * Tb / (I + h * R * dF); nw = std::fabs(nw) <= db ? (std::fabs(wx) < 1 ? 0 : nw - sign(nw) * min(db, std::fabs(nw))) : nw - sign(nw) * db; w[q_] = nw; spin[q_] += nw * h;
		const double X = fx * cs - fy * sn, Y = fx * sn + fy * cs; ex[!front] += X; ey[!front] += Y; Fx += X; Fy += Y; Mz += lx * (fx * sn + fy * cs) - ly * (fx * cs - fy * sn);
	}
	for (int e = 0; e < 2; e++) { const double k = min(1, h * 200); _fx[e] += (ex[e] - _fx[e]) * k; _fy[e] += (ey[e] - _fy[e]) * k; }
	const double spd = hypot(u, v), Dg = q * c.cda * (1 - 0.3 * wake) + (isOff ? 0.09 : 0.012) * N * min(1, spd); Fx -= sign(u) * Dg;
	// stability control brakes single wheels: that turns the car straight, and costs speed. Traction control shares its lamp
	double M = 0; if (psm > 0 && spd > 6) {
		const double rt = clamp(u * tan(st - rsn) / (c.wb * (1 + 0.0016 * u * u)), -c.mu * G * 1.1 / spd, c.mu * G * 1.1 / spd), beta = atan2(v, au);
		if (sw > 0) Mz += sw * m * 9 * (ay / max(8, spd) + 3 * (beta - slide) - r); // Power Drift: turn the car until it sits at the angle asked for, and no further
		if (sw < 1 && (std::fabs(beta) > 0.075 / psm || std::fabs(r - rt) > 0.2 / psm)) M = (1 - sw) * ((rt - r) * m * 3.5 * psm + sign(beta) * max(0, std::fabs(beta) - 0.075) * m * 34 * psm);
		Mz += M; Fx -= min(std::fabs(M) / c.tf, m * 2.5);
	}
	saving += (min(1, max(std::fabs(M) / (m * 1.2), (.85 - tc) * 3)) - saving) * min(1, h * 12);
	const double axb = Fx / m - G * gf * (N > 100 ? 1 : 0), ayb = Fy / m - G * gl * (N > 100 ? 1 : 0); const bool hold = spd < 0.4 && inp.throttle < 0.02;
	this->u += (axb + r * v) * h; this->v += (ayb - r * u) * h; this->r += Mz / c.inertia * h; if (hold) { this->u *= 0.9; this->v *= 0.9; this->r *= 0.8; }
	if (this->u < -6) this->u = -6; const double kf = 1 - exp(-h * 18); ax += (Fx / m - ax) * kf; ay += (Fy / m - ay) * kf;
	yaw += this->r * h; const double S = sin(yaw), C = cos(yaw); x += (S * this->u + C * this->v) * h; z += (C * this->u - S * this->v) * h;
	collide(nd, yaw - p.h, x0, z0); if (std::fabs(nd.d) <= (tr.mapped() ? 60 : tr.wallAt(nd.i, nd.d > 0)) + 1.05) { okx = x0; okz = z0; hasOk = true; }
}
double along(const Track& t, const F32& a, double s) { const double f = t.wrapS(s) / t.step; const int i = t.wrap((int)std::floor(f)), j = t.wrap(i + 1); const double e = f - std::floor(f); return a[i] + (a[j] - a[i]) * e; }
Driver::Driver(Car& car_, const Line& line_, double pace_, double bias_) : car(car_), line(line_), pace(pace_), bias(bias_) { out.raw = true; out.assist = 0; }
const Input& Driver::drive(double) {
	Car& c = car; const Track& t = c.tr; const Line& l = line; const double u = max(3, c.u), look = 3.5 + u * 0.26; Input& o = out;
	const double sa = c.s + look; const Pt p = t.point(sa, along(t, l.d, sa) + bias); const double dx = p.x - c.x, dz = p.z - c.z, S = sin(c.yaw), C = cos(c.yaw);
	const double fwd = dx * S + dz * C, left = dx * C - dz * S, kp = 2 * left / max(4, fwd * fwd + left * left), k = along(t, l.k, c.s + u * 0.10);
	const double kk = 0.35 * k + 0.65 * kp, ug = 0.0021, rr = (kk * u - c.r);
	o.steer = max(-0.5, min(0.5, atan(c.c.wb * kk) + ug * kk * u * u + rr * 0.045 + atan2(c.v, u) * 0.12));
	const double lim = 1.15 * c.c.apk, ff = atan2(c.v + c.a * c.r, u); o.steer = clamp(o.steer, ff - lim, ff + lim); const bool wide = max(c.slip[0], c.slip[1]) > 1.02 && std::fabs(along(t, l.d, c.s) + bias - c.d) > 0.5;
	const double pw = std::fabs(along(t, l.k, c.s)) * u * u < 4 ? 1.05 : 1, vt = along(t, l.v, c.s + u * 0.05) * pace * pw, va = along(t, l.v, c.s + u * 0.2) * pace * pw, e = min(vt, va + 1.5) - u;
	const double v1 = along(t, l.v, c.s + u * 0.3), v0 = along(t, l.v, c.s), acc = (v1 * v1 - v0 * v0) * pace * pace / (2 * max(1, u * 0.3)), lat = min(1, std::fabs(c.ay) / (c.c.mu * 9.81));
	if (e > -0.25 && acc > -1.5) { o.brake = 0; o.throttle = max(0, min(1, 0.35 + e * 0.5 + acc * 0.12)) * (lat > 0.9 ? 0.82 : 1); }
	else { o.throttle = 0; o.brake = max(0, min(1, (-acc * 0.95 - e * 2.2) / c.c.stop)); if (e > -0.5 && acc > -3) o.brake *= 0.3; }
	if (wide) { o.throttle *= 0.25; if (o.brake < 0.08) o.brake = 0.08; }
	return o;
}
}
