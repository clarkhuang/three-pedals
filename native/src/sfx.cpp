#include "sfx.h"
#include "../sound/synth.h"
#include "../sound/output.h"
namespace sfx {
static std::unique_ptr<tp::Synth> S; static std::unique_ptr<tp::Output> O; static double vol = .8;
void start() { if (S) return; S = std::make_unique<tp::Synth>(tp::Output::hardwareRate()); S->volume(vol); O = std::make_unique<tp::Output>(*S); O->start(); }
static bool hush = false; void volume(double v) { vol = v; if (S && !hush) S->volume(v); } void mute(bool on) { hush = on; if (S) S->volume(on ? 0 : vol); } void clunk(bool up, bool in) { if (S) S->clunk(up, in); } void crash(int k, double a, double side, bool in) { if (S) S->crash(k, a, side, in); } void rub(int k, double a, double slip, double side, bool in) { if (S) S->rub(k, a, slip, side, in); } void quiet() { if (S) S->quiet(); }
void update(const Car* c, int n, char focus, bool in, const double e[7], double speed, const double tyre[4][4], const int under[4], double pace) { if (!S) return; tp::Car k[3]; for (int i = 0; i < n; i++) k[i] = { c[i].id, c[i].rpm, c[i].load, c[i].boost, c[i].x, c[i].y, c[i].z, c[i].vx, c[i].vz }; tp::Amb amb{ speed, {}, pace }; for (int i = 0; i < 4; i++) amb.w[i] = { tyre[i][0], tyre[i][1], tyre[i][2], tyre[i][3], under[i] }; S->update(k, n, focus, in, { e[0], e[1], e[2], e[3], e[4], e[5], e[6] }, amb); }
}
