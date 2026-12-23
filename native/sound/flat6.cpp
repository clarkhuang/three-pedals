#include "flat6.h"
#include <algorithm>
#include <cmath>
#pragma clang fp contract(off) // no fused multiply-add, so the numbers are the JS numbers
namespace tp {
static constexpr double PI = 3.141592653589793;
void FlatSix::init(double rate, char t) {
  sr = rate; type = t; g = t == 'g'; seed = g ? 5 : t == 's' ? 3 : 1;
  static const double FG[5][3] = {{210, 1.6, .55}, {520, 1.9, .95}, {1150, 2.6, .85}, {2300, 2.4, .55}, {3900, 2.0, .28}}, FT[5][3] = {{95, 1.4, .70}, {230, 1.5, .85}, {430, 1.8, .80}, {980, 2.2, .34}, {2300, 2.0, .15}};
  for (int i = 0; i < 5; i++) { const double* F = g ? FG[i] : FT[i]; const double w = 2 * PI * F[0] / sr, a = std::sin(w) / (2 * F[1]), c = std::cos(w); f[i] = {a / (1 + a), -2 * c / (1 + a), (1 - a) / (1 + a), F[2]}; }
  auto k = [&](double s) { return std::exp(-1 / (sr * s)); }; auto low = [&](double hz) { return 1 - std::exp(-6.283 * hz / sr); };
  kB = k(g ? .0021 : .0030); kT = k(g ? .013 : .021); cB = low(g ? 3800 : 2600); cT = low(g ? 1300 : 720); pipe.assign((size_t)(int)(sr * (g ? .0041 : .0062)), 0.f);
  static const double RG[4][3] = {{118, .030, .42}, {262, .020, .50}, {610, .009, .34}, {1240, .004, .20}}, RT[5][3] = {{82, .040, .34}, {168, .030, .50}, {330, .018, .62}, {720, .0085, .50}, {1450, .0035, .30}};
  nres = g ? 4 : 5; for (int i = 0; i < nres; i++) { const double* R = g ? RG[i] : RT[i]; const double w = 6.283 * R[0] / sr, r = k(R[1]); res[i] = {2 * r * std::cos(w), r * r, R[2] * std::sin(w)}; }
  build();
}
double FlatSix::rnd() { seed = (uint32_t)((uint64_t)seed * 1664525u + 1013904223u); return seed / 4294967296.0; }
void FlatSix::build() { // wavetables: one engine cycle (two crank turns), rpm bands x load
  double phs[80]; for (double& p : phs) p = rnd() * 6.283;
  static const int H[][2] = {{1, -23}, {2, -22}, {3, -15}, {4, -12}, {5, -24}, {6, 0}, {7, -27}, {8, -26}, {9, -23}, {10, -28}, {11, -29}, {12, -19}, {13, -32}, {14, -33}, {15, -30}, {16, -33}, {18, -26}, {21, -34}, {24, -31}, {27, -38}, {30, -39}, {36, -42}, {42, -46}, {48, -50}};
  static const int L[][2] = {{1, -9}, {2, -8}, {3, -3}, {4, -7}, {5, -9}, {6, 0}, {7, -13}, {8, -14}, {9, -10}, {10, -16}, {11, -17}, {12, -11}, {13, -20}, {14, -20}, {15, -18}, {16, -22}, {18, -19}, {21, -25}, {24, -24}, {30, -31}, {36, -36}};
  double hi[64], lo[64]; for (int h = 0; h < 64; h++) { hi[h] = -46 - h * .3; lo[h] = -34 - h * .35; } for (auto& e : H) hi[e[0]] = e[1]; for (auto& e : L) lo[e[0]] = e[1];
  for (int b = 0; b < 5; b++) for (int l = 0; l < 2; l++) { const double m = b / 4.0; auto& t = tabs[b * 2 + l]; t.assign(N + 1, 0.f);
    for (int h = 1; h < 64; h++) { double a = hi[h] * m + lo[h] * (1 - m); if (g) { if (h == 12) a += 9 * m; if (h == 18) a += 9 * m; if (h == 24) a += 9 * m; if (h == 9 || h == 15) a += 5 * m; if (h == 30 || h == 36) a += 8 * m; } else if (h < 5) a += 2 * (1 - m); if (!l) a -= h > 6 ? 7 + h * .12 : h == 6 ? 4 : 0; const double A = std::pow(10, a / 20); for (int i = 0; i <= N; i++) t[i] = (float)(t[i] + A * std::sin(2 * PI * h * i / N + phs[h])); } }
}
void FlatSix::run(float* out, const P& p, int n) {
  static const double RG[5] = {900, 2500, 4500, 6500, 9000}, RT[5] = {780, 2200, 3800, 5600, 7500}; const double* R = g ? RG : RT;
  const double rpm = std::max(300.0, p.rpm), ld = p.load; int b = 0; while (b < 3 && rpm > R[b + 1]) b++; const double x = std::max(0.0, std::min(1.0, (rpm - R[b]) / (R[b + 1] - R[b]))), inc = rpm / 120 / sr * p.dop, rn = rpm / p.red;
  const float *A = tabs[b * 2].data(), *B = tabs[b * 2 + 1].data(), *C = tabs[b * 2 + 2].data(), *D = tabs[b * 2 + 3].data();
  if (p.lift > .5 && rpm > 2600) { ov = std::max(ov, std::min(1.0, (rpm - 1800) / 3400)); bov = g ? 0 : std::max(bov, p.boost); }
  const double vol = (g ? .16 + .84 * std::pow(rn, 1.25) : .24 + .76 * std::pow(rn, .85)) * (.34 + .66 * ld), drive = 1.1 + 1.9 * ld;
  for (int i = 0; i < n; i++) {
    ph += inc * jit; if (ph >= 1) { ph -= 1; jt = 1 + (rnd() - .5) * (.010 + .03 * (1 - rn)); am = 1 + (rnd() - .5) * (.10 + .22 * (1 - rn)); } jit += (jt - jit) * .01;
    const double q = ph * N; const int k = (int)q; const double fr = q - k, a = A[k] + ((double)A[k + 1] - A[k]) * fr, bb = B[k] + ((double)B[k + 1] - B[k]) * fr, c = C[k] + ((double)C[k + 1] - C[k]) * fr, d = D[k] + ((double)D[k + 1] - D[k]) * fr; double s = (a + (bb - a) * ld) * (1 - x) + (c + (d - c) * ld) * x;
    const double fire = std::fmod(ph * 6, 1.0), pulse = std::exp(-fire * 5), w = rnd() * 2 - 1; nz += (w - nz) * .35; s = s * am + nz * pulse * (g ? .20 : .26) * (.25 + .75 * ld);
    s = std::tanh(s * drive * .55) * 1.15; // blowdown edge
    double y = s * (g ? .30 : .42); for (BP& e : f) { const double v = e.b0 * (s - e.x2) - e.a1 * e.y1 - e.a2 * e.y2; e.x2 = e.x1; e.x1 = s; e.y2 = e.y1; e.y1 = v; y += v * e.g; } y *= vol;
    // overrun: single cylinders light leftover mixture in the hot exhaust, in runs with gaps and now and then a hard one
    const int cy = (int)(ph * 6); if (cy != cyl) { cyl = cy; if (ov > .02 && ld < .14 && rpm > 1500) { ov *= std::exp(-20 / rpm / (g ? .75 : 1.25)); if (rnd() < (run1 ? .17 : .24)) run1 = !run1; const bool bang = rnd() < (g ? .030 : .042) * (.35 + ov); if (bang || rnd() < (run1 ? .82 : .06)) { const double z = rnd(); hA = (bang ? .95 + .5 * z : .10 + .42 * z * z) * std::sqrt(ov) * (cy & 1 ? .82 : 1); hB = bang ? 1 : .16 + .2 * rnd(); hT = (int)(rnd() * .0016 * sr); } } else if (ld >= .14) ov *= .80; }
    if (hT >= 0 && hT-- == 0) { for (int j = 0; j < nres; j++) res[j].x += res[j].g * hA * (.8 + .4 * rnd()); eB = std::max(eB, hA * hB); eT = std::max(eT, hA * (.35 + .65 * hB)); }
    if (eT > 1e-4 || ov > .02 || tail > 0) { if (eT > 1e-4) tail = (int)(sr * .25); else tail--; eB *= kB; eT *= kT; n1 += (w - n1) * cB; n2 += (n1 - n2) * cT; double o = (w - n1 * .6) * eB * .85 + n2 * eT * 2.4;
      for (int j = 0; j < nres; j++) { Res& e = res[j]; const double v = e.x + e.a1 * e.y1 - e.a2 * e.y2; e.x = 0; e.y2 = e.y1; e.y1 = v; o += v; } // the silencer box rings
      const double d0 = pipe[pi]; pl += (d0 - pl) * .42; const double v = o - pl * .46; pipe[pi] = (float)v; pi = (pi + 1) % (int)pipe.size(); y += std::tanh(v * 1.25) * (g ? .50 : .58) * (.55 + .45 * std::min(1.0, rn * 1.3)); } // and the tailpipe sends each pulse back upside down
    if (!g) { // compressor rush, spool note and the wastegate sigh on lift
      const double bst = p.boost * ld; w0 += (w - w0) * .55; w1 += (w0 - w1) * .14; const double hp = w0 - w1; tph += (1500 + 4300 * p.boost) / sr * p.dop; if (tph > 1) tph -= 1; y += hp * bst * bst * p.turbo * .085 + std::sin(tph * 6.283) * bst * p.turbo * .0065; if (bov > .02) { bov *= std::exp(-1 / (sr * .13)); y += hp * bov * p.turbo * .30 * (.6 + .4 * std::sin(tph * 6.283 * .012)); } }
    else { w0 += (w - w0) * .30; w1 += (w0 - w1) * .06; y += (w0 - w1) * ld * rn * rn * .10 * (.5 + pulse); }
    dc += (y - dc) * .0008; out[i] = (float)((y - dc) * .62);
  }
}
}
