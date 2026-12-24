// Tyres, by ear, one voice for each wheel. A tread block grips, bends, lets go and grips again some hundreds of times a second: that is the squeal, and it is a note with a rasp in it, not whistling air.
// Each voice is told what its own wheel is doing, so the loaded outside front sings in a corner, the brakes chirp as they pulse, and a hard start howls from the back.
#pragma once
#include "knock.h"
namespace tp {
namespace tyre {
using knock::Dice; using knock::Low; using knock::Band;
enum { TARMAC, KERB, GRASS, DIRT }; // as tp::Under in native/core/track.h
constexpr float RIDGE = .32f; // metres from one ridge of a painted kerb to the next, as js/circuit.js draws them
// slip: 1 is the most grip there is, more is sliding. drive: the part of it along the wheel, + spinning up, - locking. skid: how fast rubber passes road, m/s. load: 1 is a quarter of the car
struct Wheel { double slip = 0, drive = 0, skid = 0, load = 1; int under = TARMAC; };
inline float ramp(float a, float b, float x) { x = std::clamp((x - a) / (b - a), 0.f, 1.f); return x * x * (3 - 2 * x); }
// What the ground does to a wheel, apart from the rubber's own noise. A kerb is a row of ridges: each one slaps the tyre, so the car hums at speed over .32 m, 94 a second at 30 m/s, with all its overtones.
// Grass has no edges at all: a soft brush and slow, dull bumps. Dirt is loose stones: fewer and lower knocks than before, when hundreds of bright ticks a second sounded like paper.
struct Under {
	float kerb = 0, grass = 0, dirt = 0, ph = 0, hit = 1, thud = 0, amb = 0, ambTo = 0, bump = 0, bv = 0, kn = 0, peb[3] = {}, pf[3] = { 500, 700, 900 }, pp[3] = {}; int was = TARMAC, turn = 0; Band b1, b2, b3, b4, brush, rough, rough2, knock; Low soft, soft2, rub1, slow;
	void init(double sr) { b1.tune(sr, 105, .8f); b2.tune(sr, 230, 1.0f); b3.tune(sr, 480, .9f); b4.tune(sr, 980, .8f); brush.tune(sr, 620, .45f); rough.tune(sr, 330, .7f); rough2.tune(sr, 860, .8f); knock.tune(sr, 120, .9f); }
	void run(float* out, int n, double sr, const Wheel& w, float v, float L, Dice& R) {
		const float dt = float(1 / sr), sk = (float)w.skid, k = .16f, roll = std::min(1.f, v / 24), go = std::min(1.f, (v + sk * 1.5f) / 26); const auto to = [k](float& a, float b) { a += (b - a) * k; };
		if (w.under != was) { if (v > 4 && (w.under == KERB || was == KERB)) thud = std::min(1.f, v / 30) * (w.under == KERB ? 1 : .55f); was = w.under; } // up the edge, and off it
		to(kerb, w.under == KERB ? roll * std::min(1.3f, .45f + .6f * L) : 0.f); to(grass, w.under == GRASS ? go * std::min(1.2f, .4f + .6f * L) : 0.f); to(dirt, w.under == DIRT ? go * std::min(1.2f, .4f + .6f * L) : 0.f); if (kerb + grass + dirt + thud < 1e-4f) return;
		const float rate = v / RIDGE, kd = 1 - std::exp(-2 * float(M_PI) * 75 * dt), ks = 1 - std::exp(-2 * float(M_PI) * 1500 * dt), kg = 1 - std::exp(-2 * float(M_PI) * 1300 * dt);
		for (int i = 0; i < n; i++) {
			const float x = R.two(); float o = 0;
			if (kerb > 1e-4f) { ph += rate * dt; if (ph >= 1) { ph -= 1; hit = .80f + .35f * R(); } // a quick push as the tread meets the ridge, a slower release into the gap
				const float push = ph < .20f ? std::sin(ph / .20f * float(M_PI)) : -.159f, slap = ph < .16f ? soft.tick(x, ks) : soft.tick(0, ks), q = (push + slap * 1.3f) * hit; o += (b1.tick(q) * .55f + b2.tick(q) * 1.05f + b3.tick(q) * 1.25f + b4.tick(q) * 1.0f) * kerb * .27f; }
			if (thud > 1e-4f) { o += (knock.tick(x) * 1.5f + soft2.tick(x, kd) * 5) * thud * .55f; thud *= 1 - dt * 26; }
			if (grass + dirt > 1e-4f) { if (R() < 26 * dt) ambTo = R(); amb += (ambTo - amb) * std::min(1.f, dt * 70); if (R() < (3 + v * .45f) * dt) bump = (.3f + .7f * R()) * (R() < .5f ? -1 : 1); bv += (bump - bv) * std::min(1.f, dt * 420); bump *= 1 - dt * 38; const float low = slow.tick(bv, kd) * 1.1f; o += low * (grass * .30f + dirt * .26f); }
			if (grass > 1e-4f) o += rub1.tick(brush.tick(x), kg) * grass * (.45f + .55f * amb) * .72f;
			if (dirt > 1e-4f) { o += (rough.tick(x) * 1.1f + rough2.tick(x) * .42f) * dirt * (.25f + .75f * amb * amb) * .60f; // stones turning over each other
				if (R() < (14 + 75 * dirt) * dt) { const float u = R(); peb[turn] = (.18f + .82f * u * u * u) * dirt; pf[turn] = 260 + 1150 * R() * R(); pp[turn] = 0; turn = (turn + 1) % 3; } // and the odd one against the car's floor
				for (int j = 0; j < 3; j++) if (peb[j] > 1e-4f) { pp[j] += pf[j] * dt; o += (std::sin(pp[j] * 6.2831853f) + .45f * std::sin(pp[j] * 6.2831853f * 1.62f)) * peb[j] * .17f; peb[j] *= 1 - dt * (90 + pf[j] * .16f); } }
			out[i] += o;
		}
	}
};
struct One {
	Under ground; float sing = 0, scrub = 0, f = 700, wild = 0, spin = 0, lock = 0, hiss = 0, dry = 0; // smoothed, a block at a time
	float ph[2] = {}, cyc[2] = { 1, 1 }, wob[2] = {}, to[2] = {}, gap = .02f, gapTo = .02f, drift = 0, driftTo = 0, beat = 0, beatRate = 12, hop = 0, chop = .5f, chopTo = .5f, st[2] = {}; Band body, edge, low, mid; Low air;
	void init(double sr) { ground.init(sr); body.tune(sr, 1250, 1.1f); edge.tune(sr, 2700, 1.4f); low.tune(sr, 560, .7f); mid.tune(sr, 1500, .8f); }
	// front: a 245 squeals higher than a 305
	void run(float* out, int n, double sr, const Wheel& w, float speed, bool front, float pitch, Dice& R) {
		const float dt = float(1 / sr), s = (float)w.slip, sk = (float)w.skid, L = std::pow(std::clamp((float)w.load, 0.f, 1.8f), .6f), on = w.under == TARMAC ? 1.f : w.under == KERB ? .55f : 0.f, k = .16f, held = s > .05f ? std::clamp(float(-w.drive) / s, 0.f, 1.f) : 0.f; /* how much of the slip is the brakes' */ const auto go = [k](float& v, float x) { v += (x - v) * k; };
		go(wild, ramp(1.8f, 6, s)); go(spin, ramp(1, 3, (float)w.drive)); go(lock, ramp(.75f, 1.2f, (float)-w.drive) * ramp(3, 8, speed));
		go(sing, on * ramp(.86f, 1.22f, s) * std::min(1.f, sk / 1.8f) * L * (1 - .45f * wild)); go(dry, held); go(scrub, on * ramp(.40f, 1.05f, s) * std::min(1.f, sk / 3.f) * L * (1 - dry)); go(hiss, on * std::max(wild, spin * .7f) * std::min(1.f, sk / 4.f) * L);
		go(f, (front ? 815.f : 665.f) * (1 + .14f * std::min(1.f, sk / 12)) * (1 - .08f * ((float)w.load - 1)) * (1 + .10f * lock) * (1 - .22f * spin) * (1 - .10f * wild) * pitch);
		if (sing + scrub + hiss < 1e-4f) { std::fill(out, out + n, 0.f); ground.run(out, n, sr, w, speed, L, R); return; }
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
				const float h = ph[j], q = h < .76f ? h / .38f - 1 : 1 - (h - .76f) / .12f; o += (std::tanh(q * 1.7f) + (h < .76f ? .05f : .40f) * (1 - dry) * x) * cyc[j] * (j ? .62f : 1); // it bends slowly and lets go at once
			}
			o = (body.tick(o) * 1.3f + edge.tick(o) * .95f + o * .20f) * sing * (.150f + .23f * spin) * (1 - .72f * dry); // under the brakes only a faint, clean chirp: the grinding there read as static
			o += (low.tick(x) * 1.5f + mid.tick(x) * .8f) * scrub * (.35f + .9f * chop * chop) * .30f; // rubber dragged over stone chippings: heard before the squeal, and under it
			o += (x - air.tick(x, .28f)) * hiss * (.5f + .5f * chop) * .055f; o *= bite * tramp;
			out[i] = o;
		}
		ground.run(out, n, sr, w, speed, L, R);
	}
};
struct Set {
	One w[4]; Wheel in[4]; Dice R; Band sizzle; Low dull[2], dull2[2]; float speed = 0, roll = 0, near = 1, pan = 0, pitch = 1, wide = .3f; bool inside = false; double sr = 48000;
	void init(double rate) { sr = rate; for (One& t : w) t.init(sr); sizzle.tune(sr, 700, .7f); }
	void quiet() { for (Wheel& t : in) t = {}; speed = 0; }
	void run(float* L, float* Rr, float* send, int n) { // front left, front right, rear left, rear right
		float x[256], l[256] = {}, r[256] = {}; for (int q = 0; q < 4; q++) { w[q].run(x, n, sr, in[q], speed, q < 2, pitch, R); const float p = std::clamp(pan + (q % 2 ? 1 : -1) * wide, -.9f, .9f), a = std::sqrt(.5f * (1 - p)), b = std::sqrt(.5f * (1 + p)); for (int i = 0; i < n; i++) { l[i] += x[i] * a; r[i] += x[i] * b; } }
		const float want = std::pow(std::min(speed, 90.f) / 50, 1.5f), dt = float(1 / sr), k = 1 - std::exp(-2 * float(M_PI) * 2300 * dt), g = (inside ? .62f : near) * 1.0f;
		for (int i = 0; i < n; i++) { roll += (want - roll) * dt * 8; const float z = sizzle.tick(R.two()) * roll * .13f; l[i] += z; r[i] += z; // tread on coarse tarmac, broad and dull, so that it does not hiss when the engine goes quiet under the brakes
			if (inside) { l[i] = dull2[0].tick(dull[0].tick(l[i], k), k); r[i] = dull2[1].tick(dull[1].tick(r[i], k), k); } L[i] += l[i] * g; Rr[i] += r[i] * g; send[i] += (l[i] + r[i]) * .4f * g; }
	}
};
}
}
