// The sound, kept apart because native/sound and native/core both have a Car. Positions in the game's own axes.
#pragma once
namespace sfx {
struct Car { char id; double rpm, load, boost, x, y, z, vx, vz; };
void start(); void volume(double v); void mute(bool on); /* while nobody can see the game. The player's own volume comes back after it */ void clunk(bool up, bool inside); void crash(int kind, double strength, double side, bool inside); void rub(int kind, double level, double slip, double side, bool inside); /* kinds: native/sound/knock.h */ void quiet();
void update(const Car* cars, int n, char focus, bool inside, const double ear[7] /* place, velocity x z, right x z */, double speed, const double tyre[4][4], const int under[4] /* tp::Under */, double pace);
}
