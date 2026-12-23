// JS arithmetic in C++: V8's own sin, cos, tan, atan, atan2, exp and hypot (fdlibm; Apple's differ by an ulp), and Float32Array storage with double reads.
// Every core .cpp turns contraction off: JS rounds each product, so a fused multiply-add here would not match it.
#pragma once
#include <cmath>
#include <vector>
#include <cstddef>
namespace tp {
constexpr double PI = 3.141592653589793;
// V8's functions, apart so that `using namespace tp` does not clash with <cmath>
namespace js {
double sin(double x); double cos(double x); double tan(double x); double atan(double x); double atan2(double y, double x); double exp(double x);
double hypot(double a, double b);
}
inline double clamp(double v, double a, double b) { return v < a ? a : v > b ? b : v; }
inline double min(double a, double b) { return a < b ? a : b; }
inline double max(double a, double b) { return a > b ? a : b; }
inline double sign(double v) { return v > 0 ? 1 : v < 0 ? -1 : v; }
inline double jsround(double v) { return std::floor(v + 0.5); }
// a Float32Array: stored as float, always read and computed with as double
struct F32 {
	std::vector<float> a;
	F32() = default; F32(size_t n, double v = 0) : a(n, (float)v) {}
	double operator[](size_t i) const { return a[i]; }
	void set(size_t i, double v) { a[i] = (float)v; }
	size_t size() const { return a.size(); } bool empty() const { return a.empty(); }
	const float* data() const { return a.data(); }
};
}
