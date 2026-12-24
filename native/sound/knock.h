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
constexpr Mode RUB[KNOCKS][M] = { { { 135, .0100f, .30f }, { 260, .0085f, .55f }, { 430, .0075f, .90f }, { 720, .0056f, 1.0f }, { 1180, .0040f, .80f }, { 1900, .0024f, .45f }, { 2900, .0012f, .18f } }, { { 180, .0100f, .30f }, { 390, .0095f, .60f }, { 760, .0085f, .90f }, { 1290, .0070f, .90f }, { 2040, .0044f, .60f }, { 3120, .0020f, .20f }, { 4500, .0008f, .08f } }, { { 110, .0060f, .40f }, { 240, .0040f, .70f }, { 460, .0024f, 1.0f }, { 830, .0014f, 1.0f }, { 1450, .0008f, .70f }, { 2500, .0003f, .22f }, { 4200, .0001f, .08f } }, { { 80, .0100f, .70f }, { 150, .0050f, .80f }, { 300, .0024f, .75f }, { 560, .0012f, .55f }, { 1000, .0006f, .32f }, { 1900, .0002f, .16f }, { 3400, .0001f, .06f } }, { { 90, .0060f, .60f }, { 180, .0040f, .80f }, { 340, .0025f, .90f }, { 620, .0015f, .80f }, { 1050, .0009f, .50f }, { 1700, .0003f, .20f }, { 2600, .00012f, .06f } } };
constexpr float HITS[KNOCKS] = { 0, .24f, .26f, .28f, .34f }, FOLD[KNOCKS] = { 1.f, .62f, .74f, .30f, .26f } /* how much of the car's own bodywork folds against it */, RUBS[KNOCKS] = { .21f, .16f, .13f, .10f, .13f }; // set by native/sound/knocks.cpp, against the engine at 4,300 rpm
struct Bank { // the resonances of one thing, fed with x
	float a[M] = {}, b[M] = {}, g[M] = {}, y1[M] = {}, y2[M] = {};
	void tune(double sr, const Mode* m, float bend = 1) { for (int i = 0; i < M; i++) { const float w = float(2 * M_PI * std::min(m[i].f * bend, float(sr * .42)) / sr), r = std::exp(-1.f / float(m[i].t * sr)); a[i] = 2 * r * std::cos(w); b[i] = r * r; g[i] = m[i].g * (1 - r) * 1.6f * std::sqrt(1 + 1 / (1 - r) * .002f); } }
	float tick(float x) { float o = 0; for (int i = 0; i < M; i++) { const float y = a[i] * y1[i] - b[i] * y2[i] + x * g[i] * 2; y2[i] = y1[i]; y1[i] = y; o += y; } return o; }
	void still() { for (int i = 0; i < M; i++) if (std::fabs(y1[i]) + std::fabs(y2[i]) < 1e-9f) y1[i] = y2[i] = 0; }
};
struct Low { float y = 0; float tick(float x, float k) { return y += (x - y) * k; } };
struct Band { float a1 = 0, a2 = 0, b0 = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0; void tune(double sr, float f, float q) { const float w = float(2 * M_PI * f / sr), al = std::sin(w) / (2 * q), n = 1 / (1 + al); b0 = al * n; a1 = -2 * std::cos(w) * n; a2 = (1 - al) * n; } float tick(float x) { const float y = b0 * (x - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; } };
// A car's nose or flank giving way. The first version rang at one low note, like a drum; the second was a thousand bright snaps a second, like paper being crumpled.
// Now it has the weight first (noise, so no note), then a few big folds: each one a push of some thousandths of a second into broad, low panel tones, never a single sharp tick. Little is left above 2,500 Hz.
struct Crunch {
	static constexpr int N = 30, PART = 3; float a[N], b[N], g[N], y1[N], y2[N]; Band whump, body; Low deep, deep2, dark, dark2; float A = 0, t = 1e9f, crush = .1f, amb = 0, ambTo = 0, bit = 0, bf = 0, bp = 0, amp[PART] = {}, at[PART] = {}, len[PART] = {};
	void strike(double sr, float strength, Dice& R) {
		A = strength; t = 0; crush = .040f + .150f * A; bit = amb = 0; ambTo = 1; deep = deep2 = dark = dark2 = {}; whump = body = {}; whump.tune(sr, 150 - 35 * A, .7f); body.tune(sr, 430 - 90 * A, .6f);
		for (int i = 0; i < N; i++) { const float q = (i / PART + R()) / (N / PART), f = 165 * std::pow(15.f, q), ring = .020f * std::pow(500 / f, .45f) * (.6f + .8f * R()), w = float(2 * M_PI * std::min(f, float(sr * .42)) / sr), r = std::exp(-1.f / float(ring * sr)); a[i] = 2 * r * std::cos(w); b[i] = r * r; y1[i] = y2[i] = 0; g[i] = std::sin(w) * (f > 1700 ? 1700 / f : 1) * (f < 420 ? f / 420 : 1) * (.5f + R()); }
		for (int j = 0; j < PART; j++) { amp[j] = j ? .7f : 1; at[j] = 0; len[j] = .004f + .003f * j; } // the bumper skins meet
	}
	float tick(float dt, Dice& R) {
		if (t > 2.4f) return 0; t += dt; const float n = R.two(), q = t / crush, env = std::exp(-q * q * 1.1f), k = 1 - std::exp(-2 * float(M_PI) * 2400 * dt), nd = dark2.tick(dark.tick(n, k), k); float x[PART] = {};
		if (R() < ((30 + 75 * A) * env + 9 * A * std::exp(-t / (.12f + .20f * A))) * dt) { const int j = int(R() * PART) % PART; const float u = R(); if (at[j] >= 1) { at[j] = 0; amp[j] = (.22f + .78f * u * u) * (env > .05f ? 1.f : .30f); len[j] = .003f + .009f * R(); } } // folds a second
		for (int j = 0; j < PART; j++) if (at[j] < 1) { at[j] += dt / len[j]; x[j] = nd * amp[j] * std::sin(float(M_PI) * std::min(1.f, at[j])); }
		float o = 0; for (int i = 0; i < N; i++) { const float y = a[i] * y1[i] - b[i] * y2[i] + x[i % PART] * g[i]; y2[i] = y1[i]; y1[i] = y; o += y; } o *= FOLDS;
		if (R() < 60 * dt) ambTo = R(); amb += (ambTo - amb) * std::min(1.f, dt * 260); o += body.tick(nd) * (.25f + .75f * amb) * env * (.5f + 1.0f * A); // metal and plastic pushed together, in lurches
		o += whump.tick(n) * 2.0f * (.35f + .65f * A) * std::exp(-t / (.022f + .040f * A)) * std::min(1.f, t / .0015f); { const float d = 1 - std::exp(-2 * float(M_PI) * 85 * dt); o += deep2.tick(deep.tick(n, d), d) * 20 * A * std::exp(-t / (.022f + .038f * A)) * std::min(1.f, t / .003f); } // the weight of two cars, felt as much as heard
		if (A > .6f) { if (R() < 16 * (A - .5f) * std::exp(-std::pow((t - .30f) / .22f, 2.f)) * dt) { bit = .25f + .4f * R(); bf = 1500 + 2200 * R(); bp = 0; } if (bit > 1e-3f) { bp += bf * dt; o += (std::sin(bp * 6.2831853f) + .5f * std::sin(bp * 6.2831853f * 1.73f)) * bit * .06f; bit *= 1 - dt * 150; } } // a bit of trim landing, after a hard one only
		return o;
	}
	void still() { for (int i = 0; i < N; i++) if (std::fabs(y1[i]) + std::fabs(y2[i]) < 1e-9f) y1[i] = y2[i] = 0; }
	static constexpr float FOLDS = 1.7f;
};
struct Blow { // one hit
	Bank bank; Crunch skin; Low dull, dull2; int kind = 0; float A = 0, t = 0, left = 0, side = 0; bool in = false;
	void strike(double sr, int k, float strength, float s, bool inside, Dice& R) { kind = k; A = strength; side = s; in = inside; t = 0; left = .5f + 1.7f * A; bank = {}; if (k != KNOCK_CAR) bank.tune(sr, HIT[k], (1.12f - .20f * A) * (.95f + .1f * R())); /* a bigger dent sits lower */ skin.strike(sr, k == KNOCK_TYRES || k == KNOCK_EARTH ? A * .7f : A, R); dull = dull2 = {}; }
	float tick(float dt, Dice& R) {
		if (left <= 0) return 0; left -= dt; t += dt; const float n = R.two(); float o = 0;
		if (kind != KNOCK_CAR) { float x = n * 5.5f * std::exp(-t / (.004f + .012f * A)) * std::min(1.f, t / .0007f); if (kind == KNOCK_EARTH) x += n * 1.3f * std::exp(-t / (.05f + .16f * A)); /* soil and stones */ else if (kind == KNOCK_TYRES) x += n * 1.6f * std::exp(-t / (.03f + .06f * A)); o = bank.tick(x) * A * HITS[kind]; }
		o += skin.tick(dt, R) * (.25f + .75f * A) * FOLD[kind] * SKIN; if (!in) return o; const float k = 1 - std::exp(-2 * float(M_PI) * 3000 * dt); return dull2.tick(dull.tick(o, k), k) * 1.15f;
	}
	static constexpr float SKIN = .44f;
};
struct Drag { // leaning on something. level 0..1, slip: how fast one surface passes the other, m/s
	Bank bank; Low dull, rumble; int kind = -1; float level = 0, to = 0, slip = 0, slipTo = 0, side = 0, ph = 0, post = 0, clank = 0, grip = 0, snag = 0; bool in = false;
	float tick(double sr, float dt, Dice& R) {
		level += (to - level) * std::min(1.f, dt * (to > level ? 40.f : 14.f)); slip += (slipTo - slip) * std::min(1.f, dt * 12); if (level < 1e-4f || kind < 0) return 0;
		const float n = R.two(), v = std::min(slip, 60.f); ph += (14 + v * (kind == KNOCK_CAR ? 5.5f : 2.6f)) * dt * (.7f + .6f * R()); if (ph >= 1) { ph -= 1; grip = .35f + .65f * R(); } // it sticks, then lets go
		const float saw = grip * (1 - ph) * (1 - ph) + .22f; float x = n * saw * (.9f + .05f * v);
		if (R() < 6 * level * dt) snag = 1; if (snag > .02f) { x += n * 3.2f * snag; snag *= 1 - dt * 110; } // an edge, a mirror, a wheel arch catching: a jerk, not a click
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
