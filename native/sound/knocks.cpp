// knocks <outdir> : renders every contact sound through tp::Synth over a running engine, as the game mixes them, to wav files to listen to, and prints how loud each is against the engine alone.
//   xcrun clang++ -std=gnu++20 -O2 native/sound/{knocks,synth,flat6}.cpp -o build/native/check/knocks && build/native/check/knocks dev/out/n/sound
#include "synth.h"
#include "knock.h"
#include <cstdio>
#include <functional>
#include <string>
#include <vector>
int main(int argc, char** argv) {
	const std::string out = argc > 1 ? argv[1] : "."; const double sr = 48000; const char* K[] = { "car", "rail", "concrete", "earth", "tyres" }; bool bad = false;
	auto take = [&](const std::string& name, double secs, bool inside, double speed, bool engine, std::function<void(tp::Synth&, double, double)> each, std::function<void(tp::Amb&, double)> tyres = {}, bool lift = false) {
		tp::Synth s(sr); std::vector<int16_t> pcm; float L[128], R[128]; double e = 0, pk = 0, worst = 0, win = 0; int n = 0; const int N = int(secs * sr / 128); for (int q = 0; q < N; q++) {
			const double t = q * 128 / sr - .6; if (q % 6 == 0) { tp::Car c{ 't', lift ? 6800 - 900 * std::max(0., t) : 4300, lift && t > 0 ? 0 : .6, lift && t > 0 ? 0 : .6, 0, .5, 0, 0, speed }; tp::Ear ear = inside ? tp::Ear{ .35, 1.15, -.2, 0, speed, -1, 0 } : tp::Ear{ 0, 1.6, -5.6, 0, speed, -1, 0 }; tp::Amb a{ speed }; for (auto& w : a.w) w = { .3, 0, .3, 1, 0 }; if (tyres) tyres(a, t); c.vz = ear.vz = a.speed; s.update(&c, engine, engine ? 't' : 0, inside, ear, a); each(s, t, 1 / 62.5); }
			s.render(L, R, 128); for (int i = 0; i < 128; i++) { const float a = L[i], b = R[i]; if (!std::isfinite(a + b)) bad = true; if (t > -.1) { e += a * a + b * b; n += 2; } win += (a * a + b * b - win) * .0006; worst = std::max(worst, win); pk = std::max({ pk, (double)std::fabs(a), (double)std::fabs(b) }); pcm.push_back((int16_t)(32767 * std::clamp(a, -1.f, 1.f))); pcm.push_back((int16_t)(32767 * std::clamp(b, -1.f, 1.f))); } }
		FILE* f = fopen((out + "/" + name + ".wav").c_str(), "wb"); const uint32_t bytes = uint32_t(pcm.size() * 2), h[] = { 0x46464952, 36 + bytes, 0x45564157, 0x20746d66, 16, 2u << 16 | 1, 48000, 192000, 16u << 16 | 4, 0x61746164, bytes }; fwrite(h, 4, 11, f); fwrite(pcm.data(), 2, pcm.size(), f); fclose(f);
		printf("%-22s loud %6.1f dB, loudest moment %6.1f dB, peak %.2f\n", name.c_str(), 10 * log10(e / n), 10 * log10(worst / 2), pk); };
	take("engine", 2, false, 35, true, [](tp::Synth&, double, double) {}); take("engine_inside", 2, true, 35, true, [](tp::Synth&, double, double) {});
	for (int in = 0; in < 2; in++) take(in ? "braking_inside" : "braking", 4.6, in, 45, true, [](tp::Synth&, double, double) {}, [](tp::Amb& a, double t) { a.speed = 45 - 7 * std::max(0., t); const double s = t < 0 ? .1 : .8; for (int i = 0; i < 4; i++) a.w[i] = { i < 2 ? s : s * .8, i < 2 ? -s : -s * .8, s * .085 * a.speed, i < 2 ? 1.4 : .6, 0 }; }, true); // off the gas and on the brakes, as a driver hears it: the engine's overrun and the tyres together
	for (int k = 0; k < tp::KNOCKS; k++) {
		auto three = [k](tp::Synth& s, double t, double dt) { const double at[] = { 0, 1, 2.2 }, a[] = { .25, .6, 1 }; for (int i = 0; i < 3; i++) if (t >= at[i] && t < at[i] + dt) s.crash(k, a[i], .6, false); };
		take(std::string("hit_") + K[k], 4.6, false, 35, true, three); take(std::string("hit_") + K[k] + "_alone", 4.6, false, 0, false, three);
		take(std::string("rub_") + K[k], 3.4, false, 35, true, [k](tp::Synth& s, double t, double) { s.rub(k, t < 0 || t > 2.4 ? 0 : .35 + .65 * std::min(1., t), k ? 35 : 3 + 6 * std::max(0., t), -.6, false); });
	}
	// tyres: a corner taken harder and harder; brakes held on the limit; a start with the wheels spinning, then caught; a slide; and what the ground adds
	const auto none = [](tp::Synth&, double, double) {}; const auto up = [](double t, double a, double b) { return std::clamp((t - a) / (b - a), 0., 1.); };
	const std::pair<const char*, std::function<void(tp::Amb&, double)>> T[] = {
		{ "corner", [&](tp::Amb& a, double t) { a.speed = 30; const double s = .4 + 1.0 * up(t, 0, 4); a.w[0] = { s * .9, 0, s * .1 * 30, .45, 0 }; a.w[1] = { s, 0, s * .12 * 30, 1.45, 0 }; a.w[2] = { s * .8, .1, s * .09 * 30, .6, 0 }; a.w[3] = { s * .85, .1, s * .1 * 30, 1.6, 0 }; } },
		{ "brake", [&](tp::Amb& a, double t) { a.speed = 45 - 10 * std::max(0., t); const double s = t < 0 || t > 3.6 ? .1 : 1.15; for (int i = 0; i < 4; i++) a.w[i] = { i < 2 ? s : s * .8, i < 2 ? -s : -s * .8, s * .085 * a.speed, i < 2 ? 1.4 : .6, 0 }; } },
		{ "launch", [&](tp::Amb& a, double t) { a.speed = std::max(0., t) * 7; const double k = t < 0 ? 0 : 2.6 * up(t, 0, .12) * (1 - up(t, .7, 1.1)), s = k / std::max(2.5, a.speed) / .085; for (int i = 0; i < 4; i++) a.w[i] = { i < 2 ? .05 : s + .5, i < 2 ? 0 : s + .5, i < 2 ? 0 : k + .1, i < 2 ? .6 : 1.4, 0 }; } },
		{ "slide", [&](tp::Amb& a, double t) { a.speed = 24; const double s = t < 0 ? .4 : 1 + 2.4 * std::sin(std::min(1., t / 3.6) * M_PI); for (int i = 0; i < 4; i++) a.w[i] = { i < 2 ? .9 : s, i < 2 ? 0 : .4 * s, i < 2 ? 2.2 : s * 2.6, i % 2 ? 1.4 : .6, 0 }; } },
		// two wheels on a painted kerb, slowly, then faster; on grass; in the dirt. Then easy braking, well short of the limit
		{ "kerb", [&](tp::Amb& a, double t) { a.speed = 32; for (int i = 0; i < 4; i++) a.w[i] = { .3, 0, .4, 1, t > 0 && t < 3.6 && i % 2 ? 1 : 0 }; } },
		{ "kerb_rising", [&](tp::Amb& a, double t) { a.speed = 12 + 11 * std::max(0., t); for (int i = 0; i < 4; i++) a.w[i] = { .3, 0, .4, 1, t > 0 && t < 3.6 && i % 2 ? 1 : 0 }; } },
		{ "grass", [&](tp::Amb& a, double t) { a.speed = 32; for (int i = 0; i < 4; i++) a.w[i] = { .3, 0, .4, 1, t > 0 && t < 3.6 && i % 2 ? 2 : 0 }; } },
		{ "dirt", [&](tp::Amb& a, double t) { a.speed = 32; for (int i = 0; i < 4; i++) a.w[i] = { .3, 0, .4, 1, t > 0 && t < 3.6 && i % 2 ? 3 : 0 }; } },
		{ "brake_easy", [&](tp::Amb& a, double t) { a.speed = 45 - 6 * std::max(0., t); const double s = t < 0 || t > 3.6 ? .1 : .7; for (int i = 0; i < 4; i++) a.w[i] = { i < 2 ? s : s * .8, i < 2 ? -s : -s * .8, s * .085 * a.speed, i < 2 ? 1.4 : .6, 0 }; } },
		{ "rolling", [&](tp::Amb& a, double t) { a.speed = 15 + 12 * std::max(0., t); } } };
	for (const auto& [name, f] : T) for (int in = 0; in < 2; in++) for (int e = 0; e < 2; e++) take(std::string("tyre_") + name + (in ? "_inside" : "") + (e ? "" : "_alone"), 4.6, in, 30, e, none, f);
	take("rub_car_inside", 3.4, true, 35, true, [](tp::Synth& s, double t, double dt) { if (t >= 0 && t < dt) s.crash(0, .5, -1, true); s.rub(0, t < 0 || t > 2.4 ? 0 : .8, 5, -1, true); }); if (bad) puts("NOT A NUMBER"); return bad;
}
