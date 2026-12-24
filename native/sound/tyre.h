// Tyres, by ear, one voice for each wheel. A tread block grips, bends, lets go and grips again some hundreds of times a second: that is the squeal, and it is a note with a rasp in it, not whistling air.
// Each voice is told what its own wheel is doing, so the loaded outside front sings in a corner, the brakes chirp as they pulse, and a hard start howls from the back.
#pragma once
#include "knock.h"
namespace tp {
namespace tyre {
using knock::Dice; using knock::Low;
// slip: 1 is the most grip there is, more is sliding. drive: the part of it along the wheel, + spinning up, - locking. skid: how fast rubber passes road, m/s. load: 1 is a quarter of the car
struct Wheel { double slip = 0, drive = 0, skid = 0, load = 1; bool off = false; };
inline float ramp(float a, float b, float x) { x = std::clamp((x - a) / (b - a), 0.f, 1.f); return x * x * (3 - 2 * x); }
struct Band { float a1 = 0, a2 = 0, b0 = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0; void tune(double sr, float f, float q) { const float w = float(2 * M_PI * f / sr), al = std::sin(w) / (2 * q), n = 1 / (1 + al); b0 = al * n; a1 = -2 * std::cos(w) * n; a2 = (1 - al) * n; } float tick(float x) { const float y = b0 * (x - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; } };
struct One {
	float sing = 0, scrub = 0, hiss = 0, f = 700, wild = 0, spin = 0, lock = 0, stone = 0; // smoothed, a block at a time
	float ph[2] = {}, cyc[2] = { 1, 1 }, wob[2] = {}, to[2] = {}, gap = .02f, gapTo = .02f, drift = 0, driftTo = 0, beat = 0, beatRate = 12, hop = 0, chop = .5f, chopTo = .5f, st[2] = {}, sv = 0, sf = 3000, sp = 0; Band body, edge, low, mid; Low air, boom;
	void init(double sr) { body.tune(sr, 1250, 1.1f); edge.tune(sr, 2700, 1.4f); low.tune(sr, 560, .7f); mid.tune(sr, 1500, .8f); }
	// front: a 245 squeals higher than a 305
	void run(float* out, int n, double sr, const Wheel& w, float speed, bool front, float pitch, Dice& R) {
		const float dt = float(1 / sr), s = (float)w.slip, sk = (float)w.skid, L = std::pow(std::clamp((float)w.load, 0.f, 1.8f), .6f), on = w.off ? 0.f : 1.f, k = .16f; const auto go = [k](float& v, float x) { v += (x - v) * k; };
		go(wild, ramp(1.8f, 6, s)); go(spin, ramp(1, 3, (float)w.drive)); go(lock, ramp(.75f, 1.2f, (float)-w.drive) * ramp(3, 8, speed));
		go(sing, on * ramp(.86f, 1.22f, s) * std::min(1.f, sk / 1.8f) * L * (1 - .45f * wild)); go(scrub, on * ramp(.40f, 1.05f, s) * std::min(1.f, sk / 3.f) * L); go(hiss, on * std::max(wild, spin * .7f) * std::min(1.f, sk / 4.f) * L);
		go(stone, w.off ? std::min(1.f, (speed + sk * 2) / 22) * std::min(1.f, L) : 0.f); go(f, (front ? 815.f : 665.f) * (1 + .14f * std::min(1.f, sk / 12)) * (1 - .08f * ((float)w.load - 1)) * (1 + .10f * lock) * (1 - .22f * spin) * (1 - .10f * wild) * pitch);
		if (sing + scrub + hiss + stone < 1e-4f) { std::fill(out, out + n, 0.f); return; }
		for (int i = 0; i < n; i++) {
			const float x = R.two(); float o = 0;
			// anti-lock brakes let go and bite again a dozen times a second: each bite chirps, falling
			beat += beatRate * dt; if (beat >= 1) { beat -= 1; beatRate = 10.5f + 4 * R(); } const float bite = 1 - lock * (beat < .62f ? .25f * beat : .80f), fall = 1 + lock * (.07f - .16f * std::min(beat, .62f));
			hop += (27 + 9 * chop) * dt; hop -= std::floor(hop); const float tramp = 1 - .55f * spin * (.5f + .5f * std::sin(hop * 6.2831853f)); // the axle patters as the tyres spin
			if (R() < 55 * dt) chopTo = R(); chop += (chopTo - chop) * std::min(1.f, dt * 260); if (R() < 1.5f * dt) gapTo = .004f + .038f * R(); gap += (gapTo - gap) * dt * 3;
			if (R() < 5 * dt) driftTo = R.two(); drift += (driftTo - drift) * dt * 7; // the note wanders as the road and the load change under it
			if (sing > 1e-3f) for (int j = 0; j < 2; j++) { // two patches of tread, never quite together
				if (R() < 130 * dt) to[j] = R.two(); wob[j] += (to[j] - wob[j]) * std::min(1.f, dt * 110); ph[j] += f * (j ? 1 + gap : 1) * fall * (1 + .055f * drift) * (1 + (.022f + .075f * wild + .03f * spin) * wob[j]) * dt;
				if (ph[j] >= 1) { ph[j] -= 1; cyc[j] = .72f + .5f * R() - (R() < .10f + .35f * wild + .2f * spin ? .55f * R() : 0); }
				const float h = ph[j], q = h < .76f ? h / .38f - 1 : 1 - (h - .76f) / .12f; o += (std::tanh(q * 1.7f) + (h < .76f ? .05f : .40f) * x) * cyc[j] * (j ? .62f : 1); // it bends slowly and lets go at once
			}
			o = (body.tick(o) * 1.3f + edge.tick(o) * .95f + o * .20f) * sing * (.150f + .23f * spin);
			o += (low.tick(x) * 1.5f + mid.tick(x) * .8f) * scrub * (.35f + .9f * chop * chop) * .30f; // rubber dragged over stone chippings: heard before the squeal, and under it
			o += (x - air.tick(x, .28f)) * hiss * (.5f + .5f * chop) * .055f; o *= bite * tramp;
			if (stone > 1e-3f) { if (R() < (70 + 900 * stone) * dt) { sv = (.3f + .7f * R() * R()) * stone; sf = 1500 + 4200 * R(); sp = 0; } sp += sf * dt; o += std::sin(sp * 6.2831853f) * sv * .15f + x * sv * .24f; sv *= 1 - dt * 700; o += boom.tick(x, 1 - std::exp(-2 * float(M_PI) * 110 * dt)) * stone * (.5f + chop) * .75f; } // stones, thrown up and driven over, and the thump of rough ground
			out[i] = o;
		}
	}
};
struct Set {
	One w[4]; Wheel in[4]; Dice R; Band sizzle; Low dull[2], dull2[2]; float speed = 0, roll = 0, near = 1, pan = 0, pitch = 1, wide = .3f; bool inside = false; double sr = 48000;
	void init(double rate) { sr = rate; for (One& t : w) t.init(sr); sizzle.tune(sr, 1000, .75f); }
	void quiet() { for (Wheel& t : in) t = {}; speed = 0; }
	void run(float* L, float* Rr, float* send, int n) { // front left, front right, rear left, rear right
		float x[256], l[256] = {}, r[256] = {}; for (int q = 0; q < 4; q++) { w[q].run(x, n, sr, in[q], speed, q < 2, pitch, R); const float p = std::clamp(pan + (q % 2 ? 1 : -1) * wide, -.9f, .9f), a = std::sqrt(.5f * (1 - p)), b = std::sqrt(.5f * (1 + p)); for (int i = 0; i < n; i++) { l[i] += x[i] * a; r[i] += x[i] * b; } }
		const float want = std::pow(std::min(speed, 90.f) / 50, 1.5f), dt = float(1 / sr), k = 1 - std::exp(-2 * float(M_PI) * 2300 * dt), g = (inside ? .62f : near) * 1.0f;
		for (int i = 0; i < n; i++) { roll += (want - roll) * dt * 8; const float z = sizzle.tick(R.two()) * roll * .18f; l[i] += z; r[i] += z; // tread on coarse tarmac, loudest near a thousand a second whatever the speed
			if (inside) { l[i] = dull2[0].tick(dull[0].tick(l[i], k), k); r[i] = dull2[1].tick(dull[1].tick(r[i], k), k); } L[i] += l[i] * g; Rr[i] += r[i] * g; send[i] += (l[i] + r[i]) * .4f * g; }
	}
};
}
}
