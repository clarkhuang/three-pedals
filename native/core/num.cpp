// After fdlibm (Copyright (C) 1993 by Sun Microsystems, Inc. Permission to use, copy, modify, and distribute is freely granted, provided that this notice is preserved).
#include "num.h"
#include <cstdint>
#include <cstring>
// V8 is built with fused multiply-adds, and these are its functions, so here they are fused too; hypot below is not
#pragma clang fp contract(on)
namespace tp::js {
namespace {
inline int32_t hi(double x) { uint64_t u; std::memcpy(&u, &x, 8); return (int32_t)(u >> 32); }
inline uint32_t lo(double x) { uint64_t u; std::memcpy(&u, &x, 8); return (uint32_t)u; }
inline double words(int32_t h, uint32_t l) { uint64_t u = (uint64_t)(uint32_t)h << 32 | l; double x; std::memcpy(&x, &u, 8); return x; }
double ksin(double x, double y, bool iy) {
	if ((hi(x) & 0x7fffffff) < 0x3e400000) return x;
	const double z = x * x, v = z * x, r = 8.33333333332248946124e-03 + z * (-1.98412698298579493134e-04 + z * (2.75573137070700676789e-06 + z * (-2.50507602534068634195e-08 + z * 1.58969099521155010221e-10))), S1 = -1.66666666666666324348e-01;
	return !iy ? x + v * (S1 + z * r) : x - ((z * (0.5 * y - v * r) - y) - v * S1);
}
double kcos(double x, double y) {
	const int32_t ix = hi(x) & 0x7fffffff; if (ix < 0x3e400000) return 1;
	const double z = x * x, r = z * (4.16666666666666019037e-02 + z * (-1.38888888888741095749e-03 + z * (2.48015872894767294178e-05 + z * (-2.75573143513906633035e-07 + z * (2.08757232129817482790e-09 + z * -1.13596475577881948265e-11)))));
	if (ix < 0x3FD33333) return 1 - (0.5 * z - (z * r - x * y));
	const double qx = ix > 0x3fe90000 ? 0.28125 : words(ix - 0x00200000, 0), hz = 0.5 * z - qx, a = 1 - qx; return a - (hz - (z * r - x * y));
}
// only ever asked about steering angles, far below pi/4
double ktan(double x) {
	static const double T[] = { 3.33333333333334091986e-01, 1.33333333333201242699e-01, 5.39682539762260521972e-02, 2.18694882948595424599e-02, 8.86323982359930005737e-03, 3.59207910759131235356e-03, 1.45620945432529025516e-03, 5.88041240820264096874e-04, 2.46463134818469906812e-04, 7.81794442939557092300e-05, 7.14072491382608190305e-05, -1.85586374855275456654e-05, 2.59073051863633712884e-05 };
	const int32_t hx = hi(x), ix = hx & 0x7fffffff; double y = 0; if (ix < 0x3e300000) return x;
	const bool big = ix >= 0x3FE59428; if (big) { if (hx < 0) x = -x; x = (7.85398163397448278999e-01 - x) + 3.06161699786838301793e-17; }
	double z = x * x, w = z * z, r = T[1] + w * (T[3] + w * (T[5] + w * (T[7] + w * (T[9] + w * T[11])))); const double v = z * (T[2] + w * (T[4] + w * (T[6] + w * (T[8] + w * (T[10] + w * T[12]))))), s = z * x;
	r = y + z * (s * (r + v) + y); r += T[0] * s; w = x + r;
	if (big) return (double)(1 - ((hx >> 30) & 2)) * (1 - 2.0 * (x - (w * w / (w + 1) - r)));
	return w;
}
// x - n*pi/2 as y0 + y1. Angles here stay far inside the range this reduction is good for
int rem(double x, double& y0, double& y1) {
	const double p1 = 1.57079632673412561417e+00, p1t = 6.07710050650619224932e-11, p2 = 6.07710050630396597660e-11, p2t = 2.02226624879595063154e-21, p3 = 2.02226624871116645580e-21, p3t = 8.47842766036889956997e-32;
	const int32_t hx = hi(x), ix = hx & 0x7fffffff;
	if (ix < 0x4002d97c) {
		const double s = hx > 0 ? 1 : -1; double z = x - s * p1;
		if (ix != 0x3ff921fb) { y0 = z - s * p1t; y1 = (z - y0) - s * p1t; } else { z -= s * p2; y0 = z - s * p2t; y1 = (z - y0) - s * p2t; }
		return hx > 0 ? 1 : -1;
	}
	double t = std::fabs(x); const int n = (int)(t * 6.36619772367581382433e-01 + 0.5); const double fn = n; double r = t - fn * p1, w = fn * p1t; const int j = ix >> 20;
	y0 = r - w;
	if (j - ((hi(y0) >> 20) & 0x7ff) > 16) {
		t = r; w = fn * p2; r = t - w; w = fn * p2t - ((t - r) - w); y0 = r - w;
		if (j - ((hi(y0) >> 20) & 0x7ff) > 49) { t = r; w = fn * p3; r = t - w; w = fn * p3t - ((t - r) - w); y0 = r - w; }
	}
	y1 = (r - y0) - w;
	if (hx < 0) { y0 = -y0; y1 = -y1; return -n; }
	return n;
}
}
double sin(double x) {
	const int32_t ix = hi(x) & 0x7fffffff; if (ix <= 0x3fe921fb) return ksin(x, 0, false); if (ix >= 0x7ff00000) return x - x;
	double a, b; switch (rem(x, a, b) & 3) { case 0: return ksin(a, b, true); case 1: return kcos(a, b); case 2: return -ksin(a, b, true); default: return -kcos(a, b); }
}
double cos(double x) {
	const int32_t ix = hi(x) & 0x7fffffff; if (ix <= 0x3fe921fb) return kcos(x, 0); if (ix >= 0x7ff00000) return x - x;
	double a, b; switch (rem(x, a, b) & 3) { case 0: return kcos(a, b); case 1: return -ksin(a, b, true); case 2: return -kcos(a, b); default: return ksin(a, b, true); }
}
double tan(double x) { return ktan(x); }
double atan(double x) {
	static const double H[] = { 4.63647609000806093515e-01, 7.85398163397448278999e-01, 9.82793723247329054082e-01, 1.57079632679489655800e+00 }, L[] = { 2.26987774529616870924e-17, 3.06161699786838301793e-17, 1.39033110312309984516e-17, 6.12323399573676603587e-17 };
	static const double T[] = { 3.33333333333329318027e-01, -1.99999999998764832476e-01, 1.42857142725034663711e-01, -1.11111104054623557880e-01, 9.09088713343650656196e-02, -7.69187620504482999495e-02, 6.66107313738753120669e-02, -5.83357013379057348645e-02, 4.97687799461593236017e-02, -3.65315727442169155270e-02, 1.62858201153657823623e-02 };
	const int32_t hx = hi(x), ix = hx & 0x7fffffff; int id;
	if (ix >= 0x44100000) { if (std::isnan(x)) return x + x; return hx > 0 ? H[3] + L[3] : -H[3] - L[3]; }
	if (ix < 0x3fdc0000) { if (ix < 0x3e400000) return x; id = -1; }
	else {
		x = std::fabs(x);
		if (ix < 0x3ff30000) { if (ix < 0x3fe60000) { id = 0; x = (2.0 * x - 1) / (2.0 + x); } else { id = 1; x = (x - 1) / (x + 1); } }
		else { if (ix < 0x40038000) { id = 2; x = (x - 1.5) / (1 + 1.5 * x); } else { id = 3; x = -1.0 / x; } }
	}
	const double z = x * x, w = z * z, s1 = z * (T[0] + w * (T[2] + w * (T[4] + w * (T[6] + w * (T[8] + w * T[10]))))), s2 = w * (T[1] + w * (T[3] + w * (T[5] + w * (T[7] + w * T[9]))));
	if (id < 0) return x - x * (s1 + s2);
	const double r = H[id] - ((x * (s1 + s2) - L[id]) - x); return hx < 0 ? -r : r;
}
double atan2(double y, double x) {
	const double tiny = 1.0e-300, pio4 = 7.8539816339744827900E-01, pio2 = 1.5707963267948965580E+00, pi = 3.1415926535897931160E+00, pilo = 1.2246467991473531772E-16;
	if (std::isnan(x) || std::isnan(y)) return x + y;
	const int32_t hx = hi(x), hy = hi(y), ix = hx & 0x7fffffff, iy = hy & 0x7fffffff; const uint32_t lx = lo(x), ly = lo(y);
	if (hx == 0x3ff00000 && lx == 0) return atan(y);
	const int m = ((hy >> 31) & 1) | ((hx >> 30) & 2);
	if ((iy | ly) == 0) return m < 2 ? y : m == 2 ? pi + tiny : -pi - tiny;
	if ((ix | lx) == 0) return hy < 0 ? -pio2 - tiny : pio2 + tiny;
	if (ix == 0x7ff00000) { if (iy == 0x7ff00000) return m == 0 ? pio4 : m == 1 ? -pio4 : m == 2 ? 3 * pio4 : -3 * pio4; return m == 0 ? 0.0 : m == 1 ? -0.0 : m == 2 ? pi : -pi; }
	if (iy == 0x7ff00000) return hy < 0 ? -pio2 - tiny : pio2 + tiny;
	const int k = (iy - ix) >> 20; double z = k > 60 ? pio2 + 0.5 * pilo : hx < 0 && k < -60 ? 0 : atan(std::fabs(y / x));
	switch (m) { case 0: return z; case 1: return -z; case 2: return pi - (z - pilo); default: return (z - pilo) - pi; }
}
double exp(double x) {
	const double P1 = 1.66666666666666019037e-01, P2 = -2.77777777770154933991e-03, P3 = 6.61375632143793436117e-05, P4 = -1.65339022054652515390e-06, P5 = 4.13813679705723846039e-08, H = 6.93147180369123816490e-01, L = 1.90821492927058770002e-10;
	if (std::isnan(x)) return x; if (x > 7.09782712893383973877e+02) return HUGE_VAL; if (x < -7.45133219101941108420e+02) return 0;
	const int32_t hx = hi(x), xsb = (hx >> 31) & 1, ix = hx & 0x7fffffff; double h = 0, l = 0; int k = 0;
	if (ix > 0x3fd62e42) {
		if (ix < 0x3FF0A2B2) { if (x == 1) return 2.718281828459045; h = x - (xsb ? -H : H); l = xsb ? -L : L; k = 1 - xsb - xsb; }
		else { k = (int)(1.44269504088896338700e+00 * x + (xsb ? -0.5 : 0.5)); const double t = k; h = x - t * H; l = t * L; }
		x = h - l;
	} else if (ix < 0x3e300000) return 1 + x;
	const double t = x * x, c = x - t * (P1 + t * (P2 + t * (P3 + t * (P4 + t * P5))));
	if (k == 0) return 1 - ((x * c) / (c - 2.0) - x);
	return std::ldexp(1 - ((l - (x * c) / (2.0 - c)) - h), k);
}
// V8 scales by the larger and sums with Kahan's correction
#pragma clang fp contract(off)
double hypot(double a, double b) {
	const double p = std::fabs(a), q = std::fabs(b), m = p > q ? p : q; if (m == 0) return 0;
	double sum = 0, comp = 0; for (const double v : { p, q }) { const double n = v / m, s = n * n - comp, t = sum + s; comp = (t - sum) - s; sum = t; }
	return std::sqrt(sum) * m;
}
}
