#include "guide.h"
#include "physics.h"
#pragma clang fp contract(off)
namespace tp {
Guide::Guide(const Track& t, const Line& line, const Line& profT) {
	const double st = 2; const int N = (int)std::floor(t.length / st) - 1; pos.resize(N * 6); ex.resize(N * 4);
	for (int r = 0; r < N; r++) {
		const double s = r * st, D = along(t, line.d, s), v1 = along(t, profT.v, s + 10), v0 = along(t, profT.v, s), dv = (v1 * v1 - v0 * v0) / 20;
		for (int e = 0; e < 2; e++) { const Pt p = t.point(s, D + (e - .5) * .84); float* q = &pos[(r * 2 + e) * 3]; q[0] = (float)p.x; q[1] = (float)(p.y + .025); q[2] = (float)p.z; ex[(r * 2 + e) * 2] = (float)s; ex[(r * 2 + e) * 2 + 1] = (float)(dv < 0 ? min(1, -dv / 7) : -min(1, dv / 4.5)); }
		if (r < N - 1) { const uint32_t o = r * 2; for (const uint32_t q : { o, o + 2, o + 1, o + 1, o + 2, o + 3 }) idx.push_back(q); }
	}
	uL = t.closed ? t.length : 1e9;
}
Rgba Guide::colour(double s, double e) const {
	auto ss = [](double a, double b, double x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
	auto mix = [](double a, double b, double q) { return a * (1 - q) + b * q; };
	double d = s - uS; if (uL < 1e8) { const double m = d + uL * .5; d = m - uL * std::floor(m / uL) - uL * .5; }
	const double a = ss(3, 9, d) * (1 - ss(60, 150, d)) * (s / 4 - std::floor(s / 4) <= .56 ? 1 : 0); if (a < .01) return {};
	const double brake = ss(.10, .32, e), hard = ss(.45, 1, e), pull = ss(.05, .22, -e), full = ss(.18, .85, -e);
	auto ch = [&](double white, double blue, double soft, double green, double amber, double red) { return mix(mix(mix(white, blue, uF), mix(soft, green, full), pull), mix(amber, red, hard), brake); };
	return { ch(.75, .35, .50, .02, .95, .90), ch(.80, .80, .90, .72, .55, .06), ch(.85, .95, .42, .08, .06, .03), a * .62 };
}
}
