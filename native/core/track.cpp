#include "track.h"
#include "physics.h"
#include "../src/json.h"
#include <algorithm>
#include <cstdio>
#include <cstring>
#pragma clang fp contract(off)
namespace tp {
using js::sin; using js::cos; using js::hypot;
namespace {
constexpr double CELL = 40, SQ = 8, REACH = 2.8; // REACH: from a car's middle to the end of its nose, and a little
inline int64_t square(int a, int b) { return (int64_t)a << 32 | (uint32_t)b; }
std::string slurp(const std::string& p) { std::string r; if (FILE* f = fopen(p.c_str(), "rb")) { char b[65536]; size_t n; while ((n = fread(b, 1, sizeof b, f)) > 0) r.append(b, n); fclose(f); } return r; }
// floor(x/40)*73856093 ^ floor(z/40)*19349663 with JS's ToInt32; collisions are kept, they decide the order of a search
inline int32_t key(double cx, double cz) { return (int32_t)(uint32_t)(int64_t)(cx * 73856093) ^ (int32_t)(uint32_t)(int64_t)(cz * 19349663); }
inline double ss(double a, double b, double x) { x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
}
bool Track::load(const std::string& dir) {
	const Json j = Json::parse(slurp(dir + "/track.json")); const std::string bin = slurp(dir + "/track.bin"); if (j.type != Json::Obj || bin.empty()) return false;
	id = j["id"].s; name = j["name"].s; closed = j["closed"].n != 0; width = j["width"].n; step = j["step"].n; length = j["length"].n; n = (int)j["n"].n; hasSea = j.has("sea") && j["sea"].type == Json::Num; sea = j["sea"].n;
	const Json& L = j["look"]; look = Look(); look.circuit = circuit = L["circuit"].n != 0; look.real = L["real"].n != 0; look.strip = L.has("strip") && L["strip"].type == Json::Arr; look.hasWall = L["wall"].n != 0; if (look.hasWall) look.wall = L["wall"].n; look.grip = L["grip"].n; if (L.has("fill")) look.fill = L["fill"].n; look.homeS = L["home"][0].n; look.homePace = L["home"][1].n;
	const Json& A = j["arrays"];
	auto take = [&](const char* k, auto& v, size_t unit = 0) { if (!unit) unit = sizeof(v[0]); v.clear(); if (!A.has(k)) return; v.resize((size_t)A[k][1].n * unit / sizeof(v[0])); std::memcpy(v.data(), bin.data() + (size_t)A[k][0].n, v.size() * sizeof(v[0])); };
	take("x", x.a); take("z", z.a); take("y", y.a); take("h", h.a); take("k", k.a); take("bank", bank.a); take("g", g.a); take("kv", kv.a); take("sp", sp.a); take("ap", ap.a); take("wl0", wl[0].a); take("wl1", wl[1].a); take("terrain", terrain); take("bare", bare); take("solid", solid, 4); /* counted in numbers, six to a wall */
	names.clear(); for (const Json& q : j["names"].a) names.push_back({ q[0].n, q[1].s });
	walls.clear(); for (const Json& w : j["walls"].a) { walls.emplace_back(); for (const Json& v : w.a) walls.back().push_back(v.n); }
	spans.clear(); for (const Json& q : j["spans"].a) spans.push_back({ q[0].n, q[1].n });
	bowls.clear(); for (const Json& b : j["bowls"].a) bowls.push_back({ b["s"].n, b["half"].n, b["slope"].n, b["side"].n, b["ramp"].n });
	const Json& T = j["terrain"]; tx0 = T["x0"].n; tz0 = T["z0"].n; tcell = T["cell"].n; tnx = (int)T["nx"].n; tnz = (int)T["nz"].n;
	const Json& G = j["ground"]; gx0 = G["x0"].n; gz0 = G["z0"].n; gcell = G["cell"].n; gw = (int)G["w"].n; gh = (int)G["h"].n;
	hash.clear(); for (int i = 0; i < n; i++) hash[key(std::floor(x[i] / CELL), std::floor(z[i] / CELL))].push_back(i);
	near.clear(); for (int i = 0; i < (int)solid.size(); i++) { // every square that comes within a car's reach of it
		const Solid& q = solid[i]; const double R = REACH + q.r; const int x0 = (int)std::floor((std::min(q.ax, q.bx) - R) / SQ), x1 = (int)std::floor((std::max(q.ax, q.bx) + R) / SQ), z0 = (int)std::floor((std::min(q.az, q.bz) - R) / SQ), z1 = (int)std::floor((std::max(q.az, q.bz) + R) / SQ);
		for (int a = x0; a <= x1; a++) for (int b = z0; b <= z1; b++) { const double cx = (a + .5) * SQ, cz = (b + .5) * SQ, dx = q.bx - q.ax, dz = q.bz - q.az, l = dx * dx + dz * dz, t = l > 0 ? clamp(((cx - q.ax) * dx + (cz - q.az) * dz) / l, 0, 1) : 0; if (std::hypot(cx - q.ax - dx * t, cz - q.az - dz * t) < R + SQ * .7072) near[square(a, b)].push_back(i); }
	}
	// kerbs at apexes and exits, row for row as js/road.js (the Ring) and js/circuit.js (the American circuits) draw them
	kerbs.clear(); if (circuit) { const int rows = (int)std::floor(length / 2) + 1; auto S = [&](int r) { return closed && r == rows - 1 ? length - 1e-3 : min(length - .01, r * 2.); }; kerbs.assign(rows, 0);
		for (int r = 0; r < rows; r++) { const double s = S(r); double k = 0, b = 0; for (int a = -8; a <= 12; a += 4) { const double q = at(s + a).k; if (std::fabs(q) > std::fabs(k)) k = q; } if (look.real) for (int a = 10; a <= 60; a += 10) { const double q = at(s - a).k; if (std::fabs(q) > std::fabs(b)) b = q; }
			for (int i = 0; i < 2; i++) { const double g = i ? -1 : 1; const bool out = (b * g < -.012 && std::fabs(at(s).k) < .016) || k * g < -.02; if (look.real ? k * g > .0085 || out : k * g > .0075 || k * g < -.013) kerbs[r] |= 1 << i; if (look.strip && out) kerbs[r] |= 4 << i; } } }
	return true;
}
Under Track::under(double s, double d, double px, double pz) const {
	const double out = std::fabs(d) - width / 2; if (out < -.22) return TARMAC; // half a tyre's width
	if (!kerbs.empty() && out < 2.4) { const int r = (int)(wrapS(s) / 2), m = (int)kerbs.size(); const uint8_t both = kerbs[min(r, m - 1)] & kerbs[min(r + 1, m - 1)]; if (out < (look.real ? 1.14 : 1.0) && both & (d > 0 ? 1 : 2)) return KERB; if (both & (d > 0 ? 4 : 8)) return TARMAC; }
	if (out < .12) return TARMAC; if (land() && paved(px, pz)) return look.grip > .7 ? TARMAC : DIRT; // the map knows bare ground from grass, and the grip we give it tells concrete from gravel
	return id == "bigsur" ? DIRT : GRASS;
}
const std::vector<int>& Track::around(double px, double pz) const { static const std::vector<int> none; const auto l = near.find(square((int)std::floor(px / SQ), (int)std::floor(pz / SQ))); return l == near.end() ? none : l->second; }
bool Track::walled(double ax, double az, double bx, double bz) const {
	auto side = [](double px, double pz, double qx, double qz, double x, double z) { return (qx - px) * (z - pz) - (qz - pz) * (x - px); }; const int m = (int)std::ceil(std::hypot(bx - ax, bz - az) / 3) + 1;
	for (int k = 0; k <= m; k++) for (const int i : around(ax + (bx - ax) * k / m, az + (bz - az) * k / m)) { const Solid& q = solid[i]; if ((int)q.kind != TREE && side(q.ax, q.az, q.bx, q.bz, ax, az) * side(q.ax, q.az, q.bx, q.bz, bx, bz) < 0 && side(ax, az, bx, bz, q.ax, q.az) * side(ax, az, bx, bz, q.bx, q.bz) < 0) return true; }
	return false;
}
double Track::wrapS(double s) const { const double L = length; return closed ? std::fmod(std::fmod(s, L) + L, L) : max(0, min(L, s)); }
Pt Track::at(double s) const {
	const double f = wrapS(s) / step; const int i = wrap((int)std::floor(f)), j = wrap(i + 1); const double t = f - std::floor(f);
	auto m = [&](const F32& a) { return a[i] + (a[j] - a[i]) * t; };
	const int p0 = wrap(i - 1), p3 = wrap(j + 1);
	auto c = [&](const F32& a) { const double A = a[p0], B = a[i], C = a[j], D = a[p3]; return B + 0.5 * t * (C - A + t * (2 * A - 5 * B + 4 * C - D + t * (3 * (B - C) + D - A))); };
	Pt o; o.x = c(x); o.z = c(z); o.y = c(y); o.k = m(k); o.bank = m(bank); o.g = m(g); o.kv = m(kv);
	double dh = h[j] - h[i]; if (dh > PI) dh -= 2 * PI; if (dh < -PI) dh += 2 * PI; o.h = h[i] + dh * t; o.s = wrapS(s);
	return o;
}
Pt Track::point(double s, double d) const { Pt o = at(s); const double lx = cos(o.h), lz = -sin(o.h); o.y += cross(s, d, o.bank); o.x += lx * d; o.z += lz * d; return o; }
double Track::cross(double s, double d, double bk) const {
	// positive curvature = left turn; banking drops the inside (left) edge
	return bowls.empty() ? -bk * d : -bk * d - dip(s, d);
}
double Track::dip(double s, double d) const {
	double yy = 0;
	for (const Bowl& b : bowls) {
		double ds = std::fabs(s - b.s); if (closed) ds = min(ds, length - ds); if (ds > b.half) continue;
		double e = min(1, (b.half - ds) / b.ramp); e = e * e * (3 - 2 * e); const double q = d * b.side - 0.2; if (q > 0) yy += e * b.slope * (q < 1 ? q * q / 2 : min(q, 4.4) - 0.5);
	}
	return yy;
}
Near Track::nearest(double px, double pz, int hint, double far) const {
	int bi = -1; double bd = 1e18; auto test = [&](int i) { const double dx = x[i] - px, dz = z[i] - pz, d = dx * dx + dz * dz; if (d < bd) { bd = d; bi = i; } };
	if (hint >= 0) { for (int q = -12; q <= 12; q++) test(wrap(hint + q)); if (bd > far) { bi = -1; bd = 1e18; } }
	if (bi < 0) {
		const double cx = std::floor(px / CELL), cz = std::floor(pz / CELL);
		for (int r = 0; r < 4 && bi < 0; r++) for (int a = -r; a <= r; a++) for (int b = -r; b <= r; b++) {
			if (r && std::max(std::abs(a), std::abs(b)) < r) continue;
			const auto l = hash.find(key(cx + a, cz + b)); if (l != hash.end()) for (const int i : l->second) test(i);
		}
		if (bi < 0) for (int i = 0; i < n; i += 4) test(i);
	}
	const double hh = h[bi], dx = px - x[bi], dz = pz - z[bi];
	const double al = dx * sin(hh) + dz * cos(hh), d = dx * cos(hh) - dz * sin(hh);
	return { bi, wrapS(bi * step + al), d, std::sqrt(bd) };
}
double Track::wallAt(int i, bool left) const {
	const double w = look.hasWall ? look.wall : 4.2;
	if (!ap.empty() && ap[wrap(i)] < 28) return width / 2 + .5 + (w - .5) * ap[wrap(i)] / 28;
	return !wl[0].empty() ? wl[left ? 0 : 1][wrap(i)] : width / 2 + w;
}
const std::string& Track::sectionAt(double s) const { static const std::string none; const std::string* r = &none; for (const auto& q : names) if (q.first <= s) r = &q.second; return *r; }
double Track::dem(double px, double pz) const {
	const double u = max(0, min(tnx - 1.001, (px - tx0) / tcell)), v = max(0, min(tnz - 1.001, (pz - tz0) / tcell));
	const int i = (int)std::floor(u), j = (int)std::floor(v), nx = tnx; const double a = u - i, b = v - j;
	auto H = [&](int q) { return (double)terrain[q]; };
	return (H(j * nx + i) * (1 - a) + H(j * nx + i + 1) * a) * (1 - b) + (H((j + 1) * nx + i) * (1 - a) + H((j + 1) * nx + i + 1) * a) * b;
}
// distance to the road centre and blended road height
Probe Track::probe(double px, double pz) const {
	const double cx = std::floor(px / CELL), cz = std::floor(pz / CELL), hw = width / 2; double w = 0, wy = 0, dm = 1e9, bl = 0, ba = 0; int bi = -1;
	for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) {
		const auto l = hash.find(key(cx + a, cz + b)); if (l == hash.end()) continue;
		for (const int i : l->second) {
			const double dx = px - x[i], dz = pz - z[i], d2 = dx * dx + dz * dz; if (d2 > 1700) continue;
			const double hh = h[i], ch = cos(hh), sh = sin(hh), al = dx * sh + dz * ch, la = dx * ch - dz * sh, d = std::fabs(al) < 2.6 ? std::fabs(la) : std::sqrt(d2), q = 1 / ((d2 + 2) * (d2 + 2));
			w += q; wy += q * (y[i] + g[i] * al - bank[i] * max(-hw - 1, min(hw + 1, la))); if (d < dm) { dm = d; bi = i; bl = la; ba = al; }
		}
	}
	return { dm, w != 0 ? wy / w : 0, bi, bl, ba };
}
double Track::height(double px, double pz) const {
	const Probe r = probe(px, pz); const double D = dem(px, pz); if (r.d > 38) return D;
	const double hw = width / 2, s = !sp.empty() && r.i >= 0 ? sp[r.i] : 0, q = ss(hw + 3, look.fill, r.d);
	const double ditch = look.real ? .02 * ss(hw + .5, hw + 3, r.d) : circuit ? .10 * ss(hw + .5, hw + 3, r.d) : .30 * ss(hw + .7, hw + 2.2, r.d) * (1 - ss(hw + 2.2, hw + 5, r.d)) + .05, dp = !bowls.empty() && r.i >= 0 ? dip(r.i * step + r.al, r.la) : 0, yy = (r.y - dp - ditch) * (1 - q) + D * q;
	return s > 0 ? yy * (1 - s) + (D - max(0, D - r.y + 2.5) * (1 - ss(hw + 3, hw + 12, r.d))) * s : yy;
}
int Track::bareAt(double px, double pz) const { const double i = std::floor((px - gx0) / gcell), j = std::floor((pz - gz0) / gcell); return bare.empty() || i < 0 || j < 0 || i >= gw || j >= gh ? 0 : bare[(size_t)j * gw + (size_t)i]; }
// Minimum-curvature line inside the road width, then a friction-limited speed profile.
Line raceLine(const Track& tr, const CarSpec* car, const LineOpts& o) {
	const double half = tr.width / 2 - o.margin; const int n = tr.n;
	F32 d(n), nx(n), nz(n);
	for (int i = 0; i < n; i++) { nx.set(i, cos(tr.h[i])); nz.set(i, -sin(tr.h[i])); }
	F32 lo(n, o.hasLane ? o.lane[0] : -half), hi(n, o.hasLane ? o.lane[1] : half);
	for (const Bowl& b : tr.bowls) for (double q = -jsround(b.half / tr.step) + 5; q < b.half / tr.step - 5; q++) { const int i = tr.wrap((int)(jsround(b.s / tr.step) + q)); if (b.side > 0) { lo.set(i, 1.2); hi.set(i, 3.1); } else { hi.set(i, -1.2); lo.set(i, -3.1); } }
	const int passes[4][2] = { { 8, 260 }, { 4, 260 }, { 2, 260 }, { 1, 220 } };
	for (const auto& pass : passes) { const int stride = pass[0]; for (int q = 0; q < pass[1]; q++) for (int i0 = 0; i0 < stride; i0++) for (int i = i0; i < n; i += stride) {
		const int a = tr.wrap(i - stride), b = tr.wrap(i + stride); if (a == i || b == i) continue;
		const int a2 = tr.wrap(i - 2 * stride), b2 = tr.wrap(i + 2 * stride);
		auto px = [&](int j) { return tr.x[j] + nx[j] * d[j]; }; auto pz = [&](int j) { return tr.z[j] + nz[j] * d[j]; };
		const double tx = (4 * (px(a) + px(b)) - px(a2) - px(b2)) / 6, tz = (4 * (pz(a) + pz(b)) - pz(a2) - pz(b2)) / 6;
		const double want = (tx - tr.x[i]) * nx[i] + (tz - tr.z[i]) * nz[i];
		d.set(i, max(lo[i], min(hi[i], d[i] + (want - d[i]) * 0.9)));
	} }
	F32 X(n), Z(n), K(n), ds(n);
	for (int i = 0; i < n; i++) { X.set(i, tr.x[i] + nx[i] * d[i]); Z.set(i, tr.z[i] + nz[i] * d[i]); }
	for (int i = 0; i < n; i++) {
		const int a = tr.wrap(i - 2), b = tr.wrap(i + 2); const double ax = X[i] - X[a], az = Z[i] - Z[a], bx = X[b] - X[i], bz = Z[b] - Z[i];
		const double A = hypot(ax, az), B = hypot(bx, bz), C = hypot(X[b] - X[a], Z[b] - Z[a]);
		K.set(i, A * B * C > 1e-4 ? 2 * (az * bx - ax * bz) / (A * B * C) : 0); const double l = hypot(X[tr.wrap(i + 1)] - X[i], Z[tr.wrap(i + 1)] - Z[i]); ds.set(i, l != 0 ? l : tr.step);
	}
	F32 ks = K; for (int i = 0; i < n; i++) ks.set(i, (K[tr.wrap(i - 1)] + 2 * K[i] + K[tr.wrap(i + 1)]) / 4);
	Line line{ d, ks, ds, F32(n) };
	if (car) speedProfile(tr, *car, line, o);
	return line;
}
void speedProfile(const Track& tr, const CarSpec& car, Line& line, const LineOpts& o) {
	const int n = tr.n; const double g = 9.81, rho = 1.2, m = car.mass, cap = o.cap, mu = car.mu * o.grip; F32& v = line.v;
	auto grip = [&](int i, double u) {
		const double dn = 0.5 * rho * (car.clf + car.clr) * u * u / m, N = g + dn + max(-0.75 * g, min(0.8 * g, tr.kv[i] * u * u));
		const double sg = sign(tr.bank[i] * line.k[i]); double bk = std::fabs(tr.bank[i]) * (sg != 0 ? sg : 1);
		for (const Bowl& b : tr.bowls) { const double q = std::fabs(i * tr.step - b.s); if (q < b.half - b.ramp) bk = b.slope * 0.8; }
		return max(1, mu * N + bk * g);
	};
	for (int i = 0; i < n; i++) { double u = 60; const double K = std::fabs(line.k[i]) + 1e-6; for (int q = 0; q < 12; q++) u = min(cap, 0.5 * u + 0.5 * std::sqrt(grip(i, u) / K)); v.set(i, min(cap, u)); }
	auto drive = [&](double u) { double best = 0; for (int q = 0; q < 6; q++) { const double G = car.ratios[q] * car.final, r = u / car.Rr * G * 9.549; if (r > car.redline * 0.995) continue; best = max(best, torqueAt(car, max(r, 2200)) * G * car.eff / car.Rr); } return best; };
	auto D = [&](double u) { return 0.5 * rho * car.cda * u * u + 0.012 * m * g; };
	const int laps = tr.closed ? 2 : 1;
	if (!tr.closed) v.set(0, min(v[0], o.v0));
	for (int q = 0; q < laps; q++) for (int i = 0; i < (tr.closed ? n : n - 1); i++) {
		const int j = tr.wrap(i + 1); const double u = v[i], a = grip(i, u), lat = min(1, std::fabs(line.k[i]) * u * u / a);
		const double trac = a * m * 0.72 * std::sqrt(1 - lat * lat), ax = (min(drive(u) * o.power, trac) - D(u)) / m - g * tr.g[i];
		v.set(j, min(v[j], std::sqrt(max(1, u * u + 2 * ax * line.ds[i]))));
	}
	for (int q = 0; q < laps; q++) for (int i = n - 1; i >= (tr.closed ? 0 : 1); i--) {
		const int p = tr.wrap(i - 1); const double u = v[i], a = grip(i, u), lat = min(1, std::fabs(line.k[p]) * u * u / a);
		const double bx = min(car.brake * o.brake + 0.5 * rho * (car.clf + car.clr) * u * u / m, a * 0.95) * std::sqrt(1 - lat * lat) + D(u) / m + g * tr.g[p];
		v.set(p, min(v[p], std::sqrt(u * u + 2 * max(0.5, bx) * line.ds[p])));
	}
	double T = 0; for (int i = 0; i < n - (tr.closed ? 0 : 1); i++) T += line.ds[i] / max(1, (v[i] + v[tr.wrap(i + 1)]) / 2);
	line.time = T;
}
Line worldLine(const Track& tr) {
	LineOpts o; if (!tr.circuit) { o.hasLane = true; if (tr.id == "drag") { o.lane[0] = -2.15; o.lane[1] = -.95; } else { o.lane[0] = -2.0; o.lane[1] = -1.2; } }
	return raceLine(tr, nullptr, o);
}
std::vector<double> stops(const Track& tr) {
	std::vector<double> out; for (int i = 0; i < tr.n; i++) { if (std::fabs(tr.k[i]) < .011) continue; int clear = 0; while (clear < 130 && std::fabs(tr.k[tr.wrap(i - 1 - clear)]) < .009) clear++; if (clear * tr.step > 120) out.push_back(i * tr.step); } return out;
}
}
