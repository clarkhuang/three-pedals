// 1.x's engine-worklet.js in C++: the FlatSix voice, one for one. Doubles throughout, floats only where the JS has a Float32Array.
#pragma once
#include <cstdint>
#include <vector>
namespace tp {
class FlatSix {
public:
  struct P { double rpm, load, boost, dop, turbo, lift, red; };
  void init(double sr, char type); // allocates
  void run(float* out, const P& p, int n);
private:
  static constexpr int N = 1024;
  struct BP { double b0, a1, a2, g, x1 = 0, x2 = 0, y1 = 0, y2 = 0; };
  struct Res { double a1, a2, g, x = 0, y1 = 0, y2 = 0; };
  double rnd(); void build();
  double sr = 48000, ph = 0, nz = 0, jit = 1, jt = 1, bov = 0, w0 = 0, w1 = 0, tph = 0, dc = 0, am = 1, ov = 0, hA = 0, hB = 0, eB = 0, eT = 0, n1 = 0, n2 = 0, pl = 0, kB = 0, kT = 0, cB = 0, cT = 0;
  int cyl = 0, pi = 0, tail = 0, hT = -1, nres = 0; bool g = false, run1 = true; uint32_t seed = 1; char type = 't';
  BP f[5]; Res res[5]; std::vector<float> tabs[10], pipe;
};
}
