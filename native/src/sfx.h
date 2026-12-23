// The sound, kept apart because native/sound and native/core both have a Car. Positions in the game's own axes.
#pragma once
namespace sfx {
struct Car { char id; double rpm, load, boost, x, y, z, vx, vz; };
void start(); void volume(double v); void clunk(bool up, bool inside); void thud(double a); void quiet();
void update(const Car* cars, int n, char focus, bool inside, const double ear[7] /* place, velocity x z, right x z */, double speed, double slip, bool off);
}
