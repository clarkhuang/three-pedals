// The Web Audio nodes 1.x's audio.js builds, after the Web Audio spec. The compressor's detector, which the spec leaves open, follows the
// WebKit/Blink kernel, because that is what the current app is heard through. Everything is sized up front.
#pragma once
#include <algorithm>
#include <cmath>
#include <vector>
namespace tp::wa {
constexpr int Q = 128; // render quantum
constexpr double PI = 3.141592653589793;
struct Param { // AudioParam with setTargetAtTime as Blink plays it: in floats, one step a quantum for k-rate, and it "arrives" early
  double sr = 48000, cap = 0; float v = 0, target = 0; double k = 0, kq = 0; int age = 0;
  void init(double rate, double value) { sr = rate; v = target = (float)value; k = kq = 0; }
  void set(double t, double tau) { if (moving()) arrive(); target = (float)t; k = 1 - std::exp(-1 / (tau * sr)); kq = 1 - std::exp(-Q / (tau * sr)); cap = 10 * tau * sr; age = 0; }
  bool moving() const { return v != target; }
  void arrive() { const float e = 4.539992975e-05f; if (age > cap || (target == 0 ? std::abs(v) < e : std::abs(target - v) < e * std::abs(target))) v = target; } // looked at once a quantum
  float next() { if (moving() && age % Q == 0) arrive(); const float r = v; if (moving()) { v = (float)(v + ((double)target - v) * k); age++; } return r; }
  float block() { if (moving()) arrive(); const float r = v; if (moving()) { v = (float)(v + ((double)target - v) * kq); age += Q; } return r; } // k-rate
};
struct Biquad {
  enum Type { Low, Band, Peak, Shelf };
  Type type = Low; Param f, gain; double sr = 48000, q = 1, b0 = 1, b1 = 0, b2 = 0, a1 = 0, a2 = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  void init(double rate, Type t, double hz, double Qv = 1, double db = 0) { *this = {}; sr = rate; type = t; q = Qv; f.init(rate, hz); gain.init(rate, db); coef(f.v, gain.v); }
  void coef(double hz, double db) {
    const double w = 2 * PI * std::clamp(hz / sr, 0.0, .5), c = std::cos(w), s = std::sin(w), A = std::pow(10, db / 40); double B0, B1, B2, A0, A1, A2;
    if (type == Low) { const double al = s / (2 * std::pow(10, q / 20)); B0 = (1 - c) / 2; B1 = 1 - c; B2 = B0; A0 = 1 + al; A1 = -2 * c; A2 = 1 - al; } // Q in dB
    else if (type == Band) { const double al = s / (2 * q); B0 = al; B1 = 0; B2 = -al; A0 = 1 + al; A1 = -2 * c; A2 = 1 - al; }
    else if (type == Peak) { const double al = s / (2 * q); B0 = 1 + al * A; B1 = -2 * c; B2 = 1 - al * A; A0 = 1 + al / A; A1 = -2 * c; A2 = 1 - al / A; }
    else { const double r = 2 * std::sqrt(A) * s / std::sqrt(2.0); B0 = A * ((A + 1) - (A - 1) * c + r); B1 = 2 * A * ((A - 1) - (A + 1) * c); B2 = A * ((A + 1) - (A - 1) * c - r); A0 = (A + 1) + (A - 1) * c + r; A1 = -2 * ((A - 1) + (A + 1) * c); A2 = (A + 1) + (A - 1) * c - r; }
    b0 = B0 / A0; b1 = B1 / A0; b2 = B2 / A0; a1 = A1 / A0; a2 = A2 / A0;
  }
  float tick(float in) { const double y = b0 * in + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = in; y2 = y1; y1 = y; return (float)y; }
  void run(float* io, int n) { for (int i = 0; i < n; i++) { if (f.moving() || gain.moving()) { const double hz = f.next(), db = gain.next(); coef(hz, db); } io[i] = tick(io[i]); } }
};
struct Panner { // StereoPanner, mono in
  Param pan; double l = 0, r = 0, at = 9;
  void add(const float* in, float* L, float* R) { for (int i = 0; i < Q; i++) { const double p = pan.next(); if (p != at) { at = p; const double a = (p + 1) * PI / 4; l = std::cos(a); r = std::sin(a); } L[i] += (float)(in[i] * l); R[i] += (float)(in[i] * r); } }
};
struct Noise { // looping AudioBufferSourceNode, linear interpolation
  const std::vector<float>* buf = nullptr; double pos = 0, rate = 1;
  float next() { const int n = (int)buf->size(), i = (int)pos, j = i + 1 < n ? i + 1 : 0; const double fr = pos - i; const float a = (*buf)[i], b = (*buf)[j]; pos += rate; if (pos >= n) pos -= n; return (float)(a + fr * (b - a)); }
};
struct Fft { // radix 2, complex, 2*Q points
  static constexpr int N = 2 * Q; float wr[N / 2], wi[N / 2]; int rev[N];
  Fft() { for (int i = 0; i < N / 2; i++) { wr[i] = (float)std::cos(-2 * PI * i / N); wi[i] = (float)std::sin(-2 * PI * i / N); } for (int i = 0; i < N; i++) { int r = 0; for (int b = 1, v = i; b < N; b <<= 1, v >>= 1) r = r << 1 | (v & 1); rev[i] = r; } }
  void run(float* re, float* im) const { for (int i = 0; i < N; i++) if (rev[i] > i) { std::swap(re[i], re[rev[i]]); std::swap(im[i], im[rev[i]]); }
    for (int len = 2; len <= N; len <<= 1) for (int s = 0; s < N; s += len) for (int j = 0, h = len / 2, st = N / len; j < h; j++) { const int a = s + j, b = a + h; const float tr = re[b] * wr[j * st] - im[b] * wi[j * st], ti = re[b] * wi[j * st] + im[b] * wr[j * st]; re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti; } }
};
struct Convolver { // mono in, stereo out, uniform partitions of one quantum, so no added delay. normalize = true, as the node defaults
  static constexpr int B = Q + 1; Fft fft; int P = 0, at = 0; std::vector<float> hr[2], hi[2], xr, xi; float prev[Q] = {};
  void init(const std::vector<float> (&ir)[2], double sr) {
    const int len = (int)ir[0].size(); double power = 0; for (auto& c : ir) { double s = 0; for (float v : c) s += (double)v * v; power += s; } power = std::sqrt(power / (2 * len)); if (!std::isfinite(power) || power < .000125) power = .000125; const double scale = 1 / power * std::pow(10, -58 / 20.0) * 44100 / sr; // -58 dB is Blink's figure; the spec rounds it to .00125
    P = (len + Q - 1) / Q; xr.assign((size_t)P * B, 0); xi = xr;
    for (int c = 0; c < 2; c++) { hr[c].assign((size_t)P * B, 0); hi[c] = hr[c]; for (int p = 0; p < P; p++) { float re[2 * Q] = {}, im[2 * Q] = {}; for (int i = 0; i < Q && p * Q + i < len; i++) re[i] = (float)(ir[c][p * Q + i] * scale); fft.run(re, im); std::copy(re, re + B, &hr[c][(size_t)p * B]); std::copy(im, im + B, &hi[c][(size_t)p * B]); } }
  }
  void run(const float* in, float* L, float* R) { // adds into L, R
    float re[2 * Q], im[2 * Q] = {}; std::copy(prev, prev + Q, re); std::copy(in, in + Q, re + Q); std::copy(in, in + Q, prev); fft.run(re, im); at = (at + P - 1) % P; std::copy(re, re + B, &xr[(size_t)at * B]); std::copy(im, im + B, &xi[(size_t)at * B]);
    float yr[2][B] = {}, yi[2][B] = {};
    for (int p = 0; p < P; p++) { const size_t x = (size_t)((at + p) % P) * B, h = (size_t)p * B; const float *ar = &xr[x], *ai = &xi[x]; for (int c = 0; c < 2; c++) { const float *br = &hr[c][h], *bi = &hi[c][h]; for (int k = 0; k < B; k++) { yr[c][k] += ar[k] * br[k] - ai[k] * bi[k]; yi[c][k] += ar[k] * bi[k] + ai[k] * br[k]; } } }
    // both channels come back through one inverse transform: left as the real part, right as the imaginary
    for (int k = 0; k < 2 * Q; k++) { const int m = k < B ? k : 2 * Q - k; const float s = k < B ? 1.f : -1.f; re[k] = yr[0][m] - s * yi[1][m]; im[k] = -(s * yi[0][m] + yr[1][m]); }
    fft.run(re, im); for (int i = 0; i < Q; i++) { L[i] += re[Q + i] / (2 * Q); R[i] += -im[Q + i] / (2 * Q); }
  }
};
struct Compressor { // DynamicsCompressorNode, stereo, 6 ms look-ahead
  static constexpr int Ring = 1024, Mask = Ring - 1;
  double sr = 48000, thr = 0, slope = 1, k = 5, lin = 0, kneeDb = 0, knee = 0, yknee = 0, master = 1, attackFrames = 1, a = 0, b = 0, c = 0, d = 0, e = 0, detector = 0, gain = 1, maxDiff = -1; float dl[Ring] = {}, dr[Ring] = {}; int rd = 0, wr = 0;
  static double db(double x) { return 20 * std::log10(x); } static double amp(double x) { return std::pow(10, x / 20); }
  double curve(double x, double kk) const { return x < lin ? x : lin + (1 - std::exp(-kk * (x - lin))) / kk; }
  double saturate(double x) const { return x < knee ? curve(x, k) : amp(yknee + slope * (db(x) - kneeDb)); }
  void init(double rate, double threshold, double kneeWidth, double ratio, double attack, double release) {
    sr = rate; thr = threshold; lin = amp(threshold); slope = 1 / ratio; kneeDb = threshold + kneeWidth;
    double lo = .1, hiK = 10000; k = 5; const double x = amp(kneeDb); for (int i = 0; i < 15; i++) { const double x2 = x * 1.001, m = x < lin ? 1 : (db(curve(x2, k)) - db(curve(x, k))) / (db(x2) - db(x)); if (m < slope) hiK = k; else lo = k; k = std::sqrt(lo * hiK); }
    knee = amp(kneeDb); yknee = db(curve(knee, k)); master = std::pow(1 / saturate(1), .6); attackFrames = std::max(.001, attack) * sr;
    const double r = sr * release, y1 = r * .09, y2 = r * .16, y3 = r * .42, y4 = r * .98;
    a = 0.9999999999999998 * y1 + 1.8432219684323923e-16 * y2 - 1.9373394351676423e-16 * y3 + 8.824516011816245e-18 * y4;
    b = -1.5788320352845888 * y1 + 2.3305837032074286 * y2 - 0.9141194204840429 * y3 + 0.1623677525612032 * y4;
    c = 0.5334142869106424 * y1 - 1.272736789213631 * y2 + 0.9258856042207512 * y3 - 0.18656310191776226 * y4;
    d = 0.08783463138207234 * y1 - 0.1694162967925622 * y2 + 0.08588057951595272 * y3 - 0.00429891410546283 * y4;
    e = -0.042416883008123074 * y1 + 0.1115693827987602 * y2 - 0.09764676325265872 * y3 + 0.028494263462021576 * y4;
    wr = std::min(Mask, (int)(.006 * sr)); rd = 0;
  }
  void run(float* L, float* R) {
    const double satFrames = .0025 * sr;
    for (int at = 0; at < Q; at += 32) {
      if (!std::isfinite(detector)) detector = 1;
      const double desired = std::asin(detector) / (.5 * PI); const bool releasing = desired > gain; double diff = db(gain / desired), rate;
      if (releasing) { maxDiff = -1; if (!std::isfinite(diff)) diff = -1; const double x = .25 * (std::clamp(diff, -12.0, 0.0) + 12), x2 = x * x, x3 = x2 * x, x4 = x2 * x2; rate = amp(5 / (a + b * x + c * x2 + d * x3 + e * x4)); }
      else { if (!std::isfinite(diff)) diff = 1; if (maxDiff == -1 || maxDiff < diff) maxDiff = diff; rate = 1 - std::pow(.25 / std::max(.5, maxDiff), 1 / attackFrames); }
      for (int i = at; i < at + 32; i++) {
        dl[wr] = L[i]; dr[wr] = R[i]; const double in = std::max(std::abs((double)L[i]), std::abs((double)R[i])), att = in <= .0001 ? 1 : saturate(in) / in, satRate = amp(std::max(2.0, -db(att)) / satFrames) - 1;
        detector += (att - detector) * (att > detector ? satRate : 1); detector = std::min(1.0, detector); if (!std::isfinite(detector)) detector = 1;
        if (rate < 1) gain += (desired - gain) * rate; else gain = std::min(1.0, gain * rate);
        const double g = master * std::sin(.5 * PI * gain); L[i] = (float)(dl[rd] * g); R[i] = (float)(dr[rd] * g); rd = (rd + 1) & Mask; wr = (wr + 1) & Mask;
      }
    }
  }
};
}
