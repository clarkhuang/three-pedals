// The body on its springs: see Stance in physics.h. Weight reaches the tyres two ways: at once through the links, and a moment later through the springs as the body leans on them.
#include "physics.h"
#include <algorithm>
#pragma clang fp contract(off)
namespace tp {
namespace {
constexpr double G = 9.81, TYRE[2] = { 300000, 340000 }; // the tyres are springs too, N/m, front and rear
inline double series(double a, double b) { return a * b / (a + b); }
}
double Stance::step(const CarSpec& c, double h, double z, double vz, const double fx[2], const double fy[2], const double down[2], double gf, double gl, double r) {
	const double m = c.mass, lx[2] = { c.wb * (1 - c.wdf), -c.wb * c.wdf }, half[2] = { c.tf / 2, c.tr / 2 }, F = fx[0] + fx[1], thrown = -F * c.h / c.wb; // weight thrown forward, N
	// the road tips under the car as it drives on: take out what is only the car turning on a slope
	if (!has) { _gf = gf; _gl = gl; has = true; } const double k = min(1, h * 30); wp += (clamp((gf - _gf) / h - r * gl, -1.2, 1.2) - wp) * k; wr += (clamp((gl - _gl) / h + r * gf, -1.2, 1.2) - wr) * k; _gf = gf; _gl = gl;
	const double dp = vpitch + wp, dr = vroll - wr; double all = 0, Mp = 0, Mr = 0;
	for (int e = 0; e < 2; e++) {
		const double kw = e ? c.kr : c.kf, bar = e ? c.br : c.bf, kh = series(kw, TYRE[e]), kd = series(kw + bar, TYRE[e]), share = m * (e ? 1 - c.wdf : c.wdf) / 2, cd = 2 * c.damp * std::sqrt(kh * share);
		const double both = -(z - pitch * lx[e]), vboth = -(vz - dp * lx[e]), apart = -roll * half[e], vapart = -dr * half[e]; // how far the axle's springs are pressed, together and one against the other (left +)
		const double links = F < 0 ? e ? -c.lift * thrown : c.dive * thrown : e ? -c.squat * thrown : 0, side = fy[e] * (e ? c.rcr : c.rcf) / (2 * half[e]);
		const double mean = share * G + kh * both + cd * vboth + links / 2 + max(0, both - .055) * 300000, diff = kd * apart + cd * vapart - side; // the last of mean: the bump stops
		W[e * 2] = max(0, mean + diff); W[e * 2 + 1] = max(0, mean - diff); const double w = W[e * 2] + W[e * 2 + 1]; all += w; Mp -= (w - down[e]) * lx[e]; Mr += (W[e * 2] - W[e * 2 + 1]) * half[e];
	}
	const double up = c.h - (c.rcf * c.wdf + c.rcr * (1 - c.wdf)); // the body turns about the links, so leaning also moves its weight outwards
	vpitch += (Mp - F * c.h) / c.iy * h; vroll += (Mr + (fy[0] + fy[1]) * c.h + m * G * up * roll) / c.ix * h; pitch = clamp(pitch + (vpitch + wp) * h, -.09, .09); roll = clamp(roll + (vroll - wr) * h, -.10, .10); return all;
}
}
