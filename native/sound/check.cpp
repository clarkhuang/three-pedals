// check <script> <outdir> <name>: renders a script written by native/tools/check-sound.mjs through tp::Synth. Writes <name>.mix.f32
// (stereo, interleaved) and <name>.{t,s,g}.f32 (each engine before the mix), and prints speed and allocations made while rendering.
#include "synth.h"
#include <atomic>
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <new>
#include <string>
#include <thread>
#include <vector>
static thread_local bool counting = false; static long allocs = 0;
void* operator new(size_t n) { if (counting) allocs++; void* p = std::malloc(n); if (!p) throw std::bad_alloc(); return p; }
void operator delete(void* p) noexcept { std::free(p); }
struct Ev { long q; char type; double a, b; bool inside; char focus; std::vector<tp::Car> cars; tp::Ear ear; tp::Amb amb; };
static void send(tp::Synth& s, const Ev& e) {
  if (e.type == 'U') s.update(e.cars.data(), (int)e.cars.size(), e.focus, e.inside, e.ear, e.amb); else if (e.type == 'C') s.clunk(e.a != 0, e.b != 0); else if (e.type == 'T') s.thud(e.a); else if (e.type == 'V') s.volume(e.a); else s.quiet();
}
int main(int argc, char** argv) {
  if (argc < 4) return 2; FILE* f = std::fopen(argv[1], "r"); if (!f) return 2; double sr; long quanta; if (std::fscanf(f, "%lf %ld", &sr, &quanta) != 2) return 2;
  std::vector<Ev> evs; Ev e; while (std::fscanf(f, "%ld %c", &e.q, &e.type) == 2) {
    e.cars.clear(); if (e.type == 'U') { int in, n, off; if (std::fscanf(f, " %c %d %d", &e.focus, &in, &n) != 3) return 2; e.inside = in; for (int i = 0; i < n; i++) { tp::Car c; if (std::fscanf(f, " %c %lf %lf %lf %lf %lf %lf %lf %lf", &c.id, &c.rpm, &c.load, &c.boost, &c.x, &c.y, &c.z, &c.vx, &c.vz) != 9) return 2; e.cars.push_back(c); }
      auto& a = e.ear; if (std::fscanf(f, "%lf %lf %lf %lf %lf %lf %lf %lf %lf %d", &a.x, &a.y, &a.z, &a.vx, &a.vz, &a.rx, &a.rz, &e.amb.speed, &e.amb.slip, &off) != 10) return 2; e.amb.off = off; }
    else if (e.type != 'Q') { e.b = 0; if (std::fscanf(f, "%lf", &e.a) != 1) return 2; if (e.type == 'C' && std::fscanf(f, "%lf", &e.b) != 1) return 2; }
    evs.push_back(e); }
  std::fclose(f);
  const std::string base = std::string(argv[2]) + "/" + argv[3];
  { tp::Synth s(sr); std::vector<float> mix, stem[3]; float L[128], R[128]; size_t at = 0;
    for (long q = 0; q < quanta; q++) { while (at < evs.size() && evs[at].q <= q) send(s, evs[at++]); s.render(L, R, 128); for (int i = 0; i < 128; i++) { mix.push_back(L[i]); mix.push_back(R[i]); } for (int c = 0; c < 3; c++) stem[c].insert(stem[c].end(), s.voice(c), s.voice(c) + 128); }
    auto write = [&](const std::string& n, const std::vector<float>& d) { FILE* o = std::fopen((base + n).c_str(), "wb"); std::fwrite(d.data(), 4, d.size(), o); std::fclose(o); };
    write(".mix.f32", mix); for (int c = 0; c < 3; c++) write(std::string(".") + "tsg"[c] + ".f32", stem[c]); }
  // speed, and the two threads as the game has them: one sends, one renders in callback-sized blocks that are not multiples of 128
  tp::Synth s(sr); std::vector<float> L(471), R(471); const long total = quanta * 128; std::atomic<long> done{0};
  std::thread game([&] { size_t at = 0; while (at < evs.size()) { if (evs[at].q * 128 <= done.load()) send(s, evs[at++]); else std::this_thread::yield(); } });
  const auto t0 = std::chrono::steady_clock::now(); counting = true; for (long n = 0; n < total; n += 471) { s.render(L.data(), R.data(), 471); done.store(n + 471); } counting = false;
  const double took = std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count(); game.join();
  std::printf("{\"seconds\":%g,\"wall\":%g,\"allocs\":%ld}\n", total / sr, took, allocs);
}
