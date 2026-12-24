// Contact, by ear: a knock against another car, a steel rail, concrete or a bank, and the scrape while leaning on it. New in 2.0, so there is no JavaScript twin.
// Every sound is a set of resonances (the panel, the rail, the wall) struck by a burst, by the crackle of metal giving way, or by the uneven drag of one surface over another.
#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
namespace tp {
enum { KNOCK_CAR, KNOCK_RAIL, KNOCK_CONCRETE, KNOCK_EARTH, KNOCK_TYRES, KNOCKS }; // as tp::Knock in native/core/race.h
namespace knock {
struct Dice { uint32_t s = 0x9E3779B9u; float operator()() { s ^= s << 13; s ^= s >> 17; s ^= s << 5; return s * 2.3283064e-10f; } float two() { return (*this)() * 2 - 1; } };
// one resonance: how high, how long it rings (seconds to a third), how loud
struct Mode { float f, t, g; };
constexpr int M = 7;
// what is hit                    another car: see Crunch                       a long steel beam on posts: rings                                              dull, broad                                                                       soil, gravel and wood                                                             a stack of tyres: rubber, no ring at all
constexpr Mode HIT[KNOCKS][M] = { {}, { { 121, .080f, .6f }, { 287, .16f, .6f }, { 614, .22f, .55f }, { 1093, .24f, .42f }, { 1787, .19f, .32f }, { 2811, .13f, .22f }, { 4190, .08f, .13f } }, { { 92, .030f, .8f }, { 171, .026f, .8f }, { 318, .022f, .6f }, { 640, .014f, .4f }, { 1350, .010f, .3f }, { 2600, .007f, .22f }, { 4700, .005f, .16f } }, { { 58, .050f, 1.0f }, { 103, .040f, 1 }, { 188, .030f, .6f }, { 350, .018f, .3f }, { 900, .008f, .12f }, { 2100, .005f, .07f }, { 5200, .004f, .05f } }, { { 64, .034f, 1.2f }, { 118, .028f, 1.1f }, { 205, .020f, .8f }, { 360, .012f, .45f }, { 700, .006f, .18f }, { 1300, .003f, .08f }, { 2400, .002f, .04f } } };
constexpr Mode RUB[KNOCKS][M] = { { { 420, 0.0050f, 0.30f }, { 910, 0.0042f, 0.55f }, { 1480, 0.0036f, 0.85f }, { 2260, 0.0030f, 1.00f }, { 3350, 0.0022f, 0.85f }, { 4800, 0.0014f, 0.60f }, { 6900, 0.0008f, 0.35f } }, { { 310, 0.00924f, 0.35f }, { 720, 0.00619f, 0.60f }, { 1260, 0.00455f, 0.80f }, { 2040, 0.00312f, 0.90f }, { 3120, 0.00184f, 0.80f }, { 4550, 0.00084f, 0.55f }, { 6300, 0.00040f, 0.30f } }, { { 150, 0.00531f, 0.45f }, { 420, 0.00152f, 0.55f }, { 980, 0.00058f, 0.80f }, { 1900, 0.00027f, 1.00f }, { 3100, 0.00015f, 0.95f }, { 4700, 0.00009f, 0.70f }, { 7000, 0.00005f, 0.45f } }, { { 80, 0.00995f, 0.55f }, { 150, 0.00467f, 0.65f }, { 330, 0.00193f, 0.70f }, { 700, 0.00082f, 0.60f }, { 1600, 0.00030f, 0.45f }, { 3400, 0.00012f, 0.40f }, { 6200, 0.00006f, 0.30f } }, { { 90, 0.00600f, 0.60f }, { 180, 0.00400f, 0.80f }, { 340, 0.00250f, 0.90f }, { 620, 0.00150f, 0.80f }, { 1050, 0.00090f, 0.50f }, { 1900, 0.00030f, 0.25f }, { 3600, 0.00012f, 0.12f } } };
constexpr float HITS[KNOCKS] = { 0, .24f, .26f, .28f, .34f }, FOLD[KNOCKS] = { 1.f, .62f, .74f, .30f, .26f } /* how much of the car's own bodywork folds against it */, RUBS[KNOCKS] = { .37f, .29f, .22f, .17f, .20f }; // set by native/sound/knocks.cpp, against the engine at 4,300 rpm
struct Bank { // the resonances of one thing, fed with x
	float a[M] = {}, b[M] = {}, g[M] = {}, y1[M] = {}, y2[M] = {};
	void tune(double sr, const Mode* m, float bend = 1) { for (int i = 0; i < M; i++) { const float w = float(2 * M_PI * std::min(m[i].f * bend, float(sr * .42)) / sr), r = std::exp(-1.f / float(m[i].t * sr)); a[i] = 2 * r * std::cos(w); b[i] = r * r; g[i] = m[i].g * (1 - r) * 1.6f * std::sqrt(1 + 1 / (1 - r) * .002f); } }
	float tick(float x) { float o = 0; for (int i = 0; i < M; i++) { const float y = a[i] * y1[i] - b[i] * y2[i] + x * g[i] * 2; y2[i] = y1[i]; y1[i] = y; o += y; } return o; }
	void still() { for (int i = 0; i < M; i++) if (std::fabs(y1[i]) + std::fabs(y2[i]) < 1e-9f) y1[i] = y2[i] = 0; }
};
struct Low { float y = 0; float tick(float x, float k) { return y += (x - y) * k; } };
// Thin aluminium folding. A door skin has hundreds of ways to ring, close together and gone in a few hundredths of a second, so no one note stands out: with a few low ones, as before, it was a drum.
// What is heard is the skin buckling: a thousand snaps a second at first, each setting off a different part of the panel, then a few late creaks and bits of trim landing.
struct Crunch {
	static constexpr int N = 36, PART = 3; float a[N], b[N], g[N], y1[N], y2[N]; Low low, low2, grit; float A = 0, t = 1e9f, crush = .1f, amb = 0, ambTo = 0, bit = 0, bf = 0, bp = 0; // three parts of the panel, twelve ways to ring in each
	void strike(double sr, float strength, Dice& R) {
		A = strength; t = 0; crush = .028f + .150f * A; bit = 0; low = low2 = grit = {};
		for (int i = 0; i < N; i++) { const float q = (i / PART + R()) / (N / PART), f = 330 * std::pow(24.f, q), ring = .021f * std::pow(1000 / f, .55f) * (.6f + .9f * R()), w = float(2 * M_PI * std::min(f, float(sr * .42)) / sr), r = std::exp(-1.f / float(ring * sr)); a[i] = 2 * r * std::cos(w); b[i] = r * r; y1[i] = y2[i] = 0; const float hi = f > 3600 ? 3600 / f : 1, lo = f < 1000 ? f / 1000 : 1; g[i] = std::sin(w) * hi * lo * (.5f + R()); }
	}
	float tick(float dt, Dice& R) {
		if (t > 2.4f) return 0; t += dt; const float n = R.two(), q = t / crush, env = std::exp(-q * q * 1.1f); float x[PART] = {};
		const float rate = (260 + 1250 * A) * env + 46 * A * std::exp(-t / (.10f + .22f * A)); // snaps a second
		if (R() < rate * dt) { const float u = R(); x[int(R() * PART) % PART] = (R() < .5f ? -1 : 1) * (.25f + .75f * u * u * u * u) * (env > .05f ? 1.f : .32f); }
		if (t < .0016f) for (float& v : x) v += n * .55f; // the bumper skins meet: plastic, a dry clack
		float o = 0; for (int i = 0; i < N; i++) { const float y = a[i] * y1[i] - b[i] * y2[i] + x[i % PART] * g[i]; y2[i] = y1[i]; y1[i] = y; o += y; }
		if (R() < 240 * dt) ambTo = R(); amb += (ambTo - amb) * std::min(1.f, dt * 900); o += (n - grit.tick(n, 1 - std::exp(-2 * float(M_PI) * 1500 * dt))) * amb * amb * env * (.10f + .22f * A); // paint and plastic tearing
		o += low2.tick(low.tick(R.two(), 1 - std::exp(-2 * float(M_PI) * 95 * dt)), 1 - std::exp(-2 * float(M_PI) * 95 * dt)) * 24.f * A * std::exp(-t / (.016f + .030f * A)) * std::min(1.f, t / .003f); // three tonnes of car, felt more than heard: noise, not a note
		if (A > .40f) { if (R() < 40 * (A - .3f) * std::exp(-std::pow((t - .26f) / .24f, 2.f)) * dt) { bit = .25f + .5f * R(); bf = 3100 + 5200 * R(); bp = 0; } if (bit > 1e-3f) { bp += bf * dt; o += (std::sin(bp * 6.2831853f) + .6f * std::sin(bp * 6.2831853f * 1.73f)) * bit * .10f; bit *= 1 - dt * 190; } } // bits of trim and lamp landing
		return o;
	}
	void still() { for (int i = 0; i < N; i++) if (std::fabs(y1[i]) + std::fabs(y2[i]) < 1e-9f) y1[i] = y2[i] = 0; }
};
struct Blow { // one hit
	Bank bank; Crunch skin; Low dull, dull2; int kind = 0; float A = 0, t = 0, left = 0, side = 0; bool in = false;
	void strike(double sr, int k, float strength, float s, bool inside, Dice& R) { kind = k; A = strength; side = s; in = inside; t = 0; left = .5f + 1.7f * A; bank = {}; if (k != KNOCK_CAR) bank.tune(sr, HIT[k], (1.12f - .20f * A) * (.95f + .1f * R())); /* a bigger dent sits lower */ skin.strike(sr, k == KNOCK_TYRES || k == KNOCK_EARTH ? A * .7f : A, R); dull = dull2 = {}; }
	float tick(float dt, Dice& R) {
		if (left <= 0) return 0; left -= dt; t += dt; const float n = R.two(); float o = 0;
		if (kind != KNOCK_CAR) { float x = n * 5.5f * std::exp(-t / (.004f + .012f * A)) * std::min(1.f, t / .0007f); if (kind == KNOCK_EARTH) x += n * 1.3f * std::exp(-t / (.05f + .16f * A)); /* soil and stones */ else if (kind == KNOCK_TYRES) x += n * 1.6f * std::exp(-t / (.03f + .06f * A)); o = bank.tick(x) * A * HITS[kind]; if (kind == KNOCK_EARTH) o += n * .03f * A * A * std::exp(-std::pow((t - .10f) / .16f, 2.f)); /* leaves */ }
		o += skin.tick(dt, R) * (.25f + .75f * A) * FOLD[kind] * SKIN; if (!in) return o; const float k = 1 - std::exp(-2 * float(M_PI) * 3000 * dt); return dull2.tick(dull.tick(o, k), k) * 1.15f;
	}
	static constexpr float SKIN = .60f;
};
struct Drag { // leaning on something. level 0..1, slip: how fast one surface passes the other, m/s
	Bank bank; Low dull, rumble; int kind = -1; float level = 0, to = 0, slip = 0, slipTo = 0, side = 0, ph = 0, post = 0, clank = 0, grip = 0; bool in = false;
	float tick(double sr, float dt, Dice& R) {
		level += (to - level) * std::min(1.f, dt * (to > level ? 40.f : 14.f)); slip += (slipTo - slip) * std::min(1.f, dt * 12); if (level < 1e-4f || kind < 0) return 0;
		const float n = R.two(), v = std::min(slip, 60.f); ph += (14 + v * (kind == KNOCK_CAR ? 5.5f : 2.6f)) * dt * (.7f + .6f * R()); if (ph >= 1) { ph -= 1; grip = .35f + .65f * R(); } // it sticks, then lets go
		const float saw = grip * (1 - ph) * (1 - ph) + .22f; float x = n * saw * (.9f + .05f * v);
		if (R() < (kind == KNOCK_CAR ? 16.f : 7.f) * level * dt) x += R.two() * (kind == KNOCK_CAR ? 26 : 16); // an edge, a mirror, a wheel arch catching
		if (kind == KNOCK_RAIL) { post += v / 4 * dt; if (post >= 1) { post -= 1; clank = 1; } if (clank > .01f) { x += n * 7 * clank; clank *= 1 - dt * 160; } } // the posts, four metres apart
		float o = bank.tick(x) * level * RUBS[kind]; o -= rumble.tick(o, 1 - std::exp(-2 * float(M_PI) * (kind == KNOCK_EARTH ? 45 : 150) * dt)); return in ? dull.tick(o, 1 - std::exp(-2 * float(M_PI) * 2600 * dt)) : o;
	}
};
struct All {
	double sr = 48000; Dice R; Blow blow[5]; int next = 0; Drag car, wall;
	void hit(int kind, double strength, double side, bool inside) { blow[next].strike(sr, std::clamp(kind, 0, KNOCKS - 1), (float)std::clamp(strength, 0., 1.), (float)std::clamp(side, -1., 1.), inside, R); next = (next + 1) % 5; }
	void rub(int kind, double level, double slip, double side, bool inside) { Drag& d = kind == KNOCK_CAR ? car : wall; if (level > 0 && d.kind != kind) { d.kind = std::clamp(kind, 0, KNOCKS - 1); d.bank = {}; d.bank.tune(sr, knock::RUB[d.kind]); } d.to = (float)std::clamp(level, 0., 1.); d.slipTo = (float)slip; d.side = (float)side; d.in = inside; }
	void quiet() { car.to = wall.to = 0; }
	// adds to L and R, and to the send for the outdoor slap
	void run(float* L, float* Rr, float* send, int n) {
		const float dt = float(1 / sr); auto put = [&](int i, float o, float side) { o = .95f * std::tanh(o * 1.05f); L[i] += o * (1 + .45f * side) * .8f; Rr[i] += o * (1 - .45f * side) * .8f; send[i] += o * .5f; }; // side: 1 is the car's left
		for (Blow& b : blow) if (b.left > 0) { for (int i = 0; i < n; i++) put(i, b.tick(dt, R), b.side); b.bank.still(); b.skin.still(); }
		for (Drag* d : { &car, &wall }) if (d->to > 0 || d->level > 1e-4f) { for (int i = 0; i < n; i++) put(i, d->tick(sr, dt, R), d->side); d->bank.still(); }
	}
};
}
}
