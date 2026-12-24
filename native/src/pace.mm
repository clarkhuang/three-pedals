#include "pace.h"
#include <algorithm>
#include <cmath>
#include <cstring>
#import <Foundation/Foundation.h>
#import <Metal/Metal.h>
#include <TargetConditionals.h>
#if !TARGET_OS_IPHONE
#import <IOKit/IOKitLib.h>
#endif
// megapixels shown, the level, and ms per picture on an M4 Pro (20 cores) as a fixed part and a part per megapixel. Measured in December 2026: level 1 and 2 on Big Sur with the lighter cars, the finer ones on Sebring and the Ring before those. Levels 3 to 5 were measured with ray tracing, which is gone, so they are on the safe side. Level 0 and 1 are for the open roads: under the trees of the Karussell the fixed part is 1.8 to 2.7 ms more
static const struct { double mp; int level; double fix, per; } LADDER[Pace::TOP + 1] = { { .9, 0, 2.9, 1.4 }, { 1.4, 0, 2.9, 1.4 }, { 2.1, 0, 2.9, 1.4 }, { 2.1, 1, 3.4, 1.4 }, { 2.1, 2, 3.6, 1.45 }, { 2.8, 3, 4, 2.2 }, { 4.5, 3, 4, 2.2 }, { 4.5, 4, 4, 2.8 }, { 5, 5, 4, 3.3 }, { 9, 5, 4, 3.3 } };
#if TARGET_OS_IPHONE
static const int FLOOR = 1, START = 1, LAST = 3; // solid trees further out (level 2) take about 170 MB more, which a phone cannot spare
#else
static const int FLOOR = 0, START = 3, LAST = Pace::TOP; // below 2.1 megapixels a Mac's screen shows the blur, so the guess never starts there. A Mac that turns out too slow lightens its shadows first, then goes there: a stutter is worse
#endif
void Pace::begin(double mp) {
	view = mp; id<MTLDevice> d = MTLCreateSystemDefaultDevice(); const char* s = d.name.UTF8String; strncpy(chip, s ? s : "", sizeof chip - 1); int cores = 0, gen = 0;
#if TARGET_OS_IPHONE
	const char* a = strstr(chip, "Apple A"); gen = a ? atoi(a + 7) : 0; const bool pro = strstr(chip, "Pro"); if (gen) { cores = gen < 15 ? 4 : pro || gen < 17 ? 5 : 5; power = cores * (gen <= 14 ? .30 : gen == 15 ? .33 : gen == 16 ? .36 : gen == 17 ? .40 : gen == 18 ? .43 : .50) / 8.6; }
#else
	io_service_t g = IOServiceGetMatchingService(kIOMainPortDefault, IOServiceMatching("AGXAccelerator")); if (g) { if (CFTypeRef v = IORegistryEntryCreateCFProperty(g, CFSTR("gpu-core-count"), nullptr, 0)) { if (CFGetTypeID(v) == CFNumberGetTypeID()) CFNumberGetValue((CFNumberRef)v, kCFNumberIntType, &cores); CFRelease(v); } IOObjectRelease(g); }
#endif
	if (!gen) { const char* m = strstr(chip, "Apple M"); gen = m ? atoi(m + 7) : 1; const double each[] = { .32, .32, .36, .38, .43 }; power = (cores ? cores : 8) * (gen > 4 ? .5 : each[std::max(gen, 0)]) / 8.6; } // teraflops per core, near enough
	if (const char* w = getenv("TP_POWER")) { slower = power / atof(w); power = atof(w); } // to see what a smaller machine would be given
	prefer(0);
}
Pace::Step Pace::step(int i) const { return { LADDER[i].level, (float)std::min(1., std::sqrt(LADDER[i].mp / view)) }; }
double Pace::guess(int i) const { const double rays = LADDER[i].level > 2 && power < .5 ? 1.25 : 1; return (LADDER[i].fix + LADDER[i].per * std::min(view, LADDER[i].mp)) * rays / power; }
bool Pace::same(int a, int b) const { const Step x = step(a), y = step(b); return x.level == y.level && std::fabs(x.size - y.size) < .02f; }
void Pace::prefer(int q, bool again) { mode = q; if (!again) return; const int low = q == 1 ? 0 : START; want = low; for (int i = low + 1; i <= LAST; i++) if (guess(i) < budget() * .9) want = i; while (want > low && same(want, want - 1)) want--; for (double& b : barred) b = 0; for (double& w : wait) w = 45; sum = walls = n = calm = 0; }
bool Pace::frame(double ms, double wall) {
	ms = std::min(ms, wall * 1.02) * slower; // pictures overlap on the chip when it is behind
	if (wall > 90 && ms < wall * .5) return false; // a hitch, with the chip idle
	clock += wall / 1000; sum += ms; walls += wall; if (++n < 60 && (n < 12 || walls < 1500)) return false; // a machine that is far behind should not wait sixty slow pictures for help
	 const double a = took = sum / n, w = shown = walls / n; sum = walls = n = 0; const double b = budget(); const int low = mode == 1 ? 0 : FLOOR;
	if (a > b * 1.08 || (w > (mode == 1 ? 13 : 20.5) && a > b * .8)) { calm = 0; if (want <= low) return false; barred[want] = clock + wait[want]; wait[want] = std::min(wait[want] * 2, 600.); int k = want - 1; while (k > low && (same(k, want) || guess(k) * a / guess(want) > b)) k--; want = k; return true; } // straight to a step that should fit
	int up = want + 1; while (up <= LAST && same(up, want)) up++; if (up > LAST || clock < barred[up] || a * guess(up) / guess(want) > b * .92) { calm = 0; return false; } if (++calm < 4) return false; calm = 0; want = up; return true; // four good seconds before trying the next
}
