// The whole sound of 1.x's audio.js and 1.x's engine-worklet.js, in plain C++. One game thread calls the methods, one audio thread calls
// render. render neither allocates nor locks: the calls cross over in a fixed queue and take effect at the next 128 frames, as
// Web Audio's do. The constructor is the JS start(): it allocates, and fades the master up to volume.
#pragma once
#include <array>
#include <cstdint>
#include <memory>
namespace tp {
struct CarSpec { char id; double redline; }; // id is 't', 's' or 'g'
struct Car { char id; double rpm, load, boost, x, y, z, vx, vz; };
struct Ear { double x, y, z, vx, vz, rx, rz; }; // the listener: position, velocity, camera right vector
struct Wheel { double slip, drive, skid, load; int under; }; // tyre.h says what each is
struct Amb { double speed; Wheel w[4]; double pace = 1; }; // front left, front right, rear left, rear right. pace: under 1 in slow motion
class Synth {
public:
  explicit Synth(double sampleRate, std::array<CarSpec, 3> cars = {{{'t', 7500}, {'s', 7500}, {'g', 9000}}}, uint32_t seed = 1);
  ~Synth();
  // game thread (one thread only)
  void volume(double v);
  void clunk(bool up, bool inside);
  void crash(int kind, double strength, double side, bool inside); // knock.h: what was hit, how hard 0..1, on which side (1 left, -1 right)
  void rub(int kind, double level, double slip, double side, bool inside); // every frame while touching, then once with level 0
  void update(const Car* cars, int n, char focus, bool inside, const Ear& ear, const Amb& amb); // focus 0 = none
  void quiet();
  // audio thread
  void render(float* L, float* R, int n);
  double sampleRate() const;
  const float* voice(int car) const; // the last 128 frames of one engine before the mix, for native/sound/knocks.cpp
private:
  struct Impl; std::unique_ptr<Impl> m;
};
}
