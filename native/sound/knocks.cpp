// knocks <outdir> : renders every contact sound through tp::Synth over a running engine, as the game mixes them, to wav files to listen to, and prints how loud each is against the engine alone.
//   xcrun clang++ -std=gnu++20 -O2 native/sound/{knocks,synth,flat6}.cpp -o build/native/check/knocks && build/native/check/knocks dev/out/n/sound
#include "synth.h"
#include "knock.h"
#include <cstdio>
#include <functional>
#include <string>
#include <vector>
int main(int argc, char** argv) {
	const std::string out = argc > 1 ? argv[1] : "."; const double sr = 48000; const char* K[] = { "car", "rail", "concrete", "earth" }; bool bad = false;
	auto take = [&](const std::string& name, double secs, bool inside, double speed, std::function<void(tp::Synth&, double, double)> each) {
		tp::Synth s(sr); std::vector<int16_t> pcm; float L[128], R[128]; double e = 0, pk = 0, worst = 0, win = 0; int n = 0; const int N = int(secs * sr / 128); for (int q = 0; q < N; q++) {
			const double t = q * 128 / sr - .6; if (q % 6 == 0) { tp::Car c{ 't', 4300, .6, .6, 0, .5, 0, 0, speed }; tp::Ear ear = inside ? tp::Ear{ .35, 1.15, -.2, 0, speed, -1, 0 } : tp::Ear{ 0, 1.6, -5.6, 0, speed, -1, 0 }; s.update(&c, 1, 't', inside, ear, { speed, .5, false }); each(s, t, 1 / 62.5); }
			s.render(L, R, 128); for (int i = 0; i < 128; i++) { const float a = L[i], b = R[i]; if (!std::isfinite(a + b)) bad = true; if (t > -.1) { e += a * a + b * b; n += 2; } win += (a * a + b * b - win) * .0006; worst = std::max(worst, win); pk = std::max({ pk, (double)std::fabs(a), (double)std::fabs(b) }); pcm.push_back((int16_t)(32767 * std::clamp(a, -1.f, 1.f))); pcm.push_back((int16_t)(32767 * std::clamp(b, -1.f, 1.f))); } }
		FILE* f = fopen((out + "/" + name + ".wav").c_str(), "wb"); const uint32_t bytes = uint32_t(pcm.size() * 2), h[] = { 0x46464952, 36 + bytes, 0x45564157, 0x20746d66, 16, 2u << 16 | 1, 48000, 192000, 16u << 16 | 4, 0x61746164, bytes }; fwrite(h, 4, 11, f); fwrite(pcm.data(), 2, pcm.size(), f); fclose(f);
		printf("%-22s loud %6.1f dB, loudest moment %6.1f dB, peak %.2f\n", name.c_str(), 10 * log10(e / n), 10 * log10(worst / 2), pk); };
	take("engine", 2, false, 35, [](tp::Synth&, double, double) {}); take("engine_inside", 2, true, 35, [](tp::Synth&, double, double) {});
	for (int k = 0; k < tp::KNOCKS; k++) {
		take(std::string("hit_") + K[k], 4.6, false, 35, [k](tp::Synth& s, double t, double dt) { const double at[] = { 0, 1, 2.2 }, a[] = { .25, .6, 1 }; for (int i = 0; i < 3; i++) if (t >= at[i] && t < at[i] + dt) s.crash(k, a[i], .6, false); });
		take(std::string("rub_") + K[k], 3.4, false, 35, [k](tp::Synth& s, double t, double) { s.rub(k, t < 0 || t > 2.4 ? 0 : .35 + .65 * std::min(1., t), k ? 35 : 3 + 6 * std::max(0., t), -.6, false); });
	}
	take("rub_car_inside", 3.4, true, 35, [](tp::Synth& s, double t, double dt) { if (t >= 0 && t < dt) s.crash(0, .5, -1, true); s.rub(0, t < 0 || t > 2.4 ? 0 : .8, 5, -1, true); }); if (bad) puts("NOT A NUMBER"); return bad;
}
