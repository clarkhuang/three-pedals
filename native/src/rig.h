// 1.x's cameras.js: every camera in the game. Works in the game's own axes (+x is the car's left); Stage turns the result round for the engine.
#pragma once
#include "../core/physics.h"
#include <map>
#include <string>
#include <vector>
struct V3 { double x = 0, y = 0, z = 0; V3 operator+(V3 b) const { return { x + b.x, y + b.y, z + b.z }; } V3 operator-(V3 b) const { return { x - b.x, y - b.y, z - b.z }; } V3 operator*(double k) const { return { x * k, y * k, z * k }; } };
inline double dot(V3 a, V3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; } inline double len(V3 a) { return std::sqrt(dot(a, a)); } inline V3 norm(V3 a) { double l = len(a); return l > 0 ? a * (1 / l) : a; } inline V3 cross(V3 a, V3 b) { return { a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x }; } inline V3 mix(V3 a, V3 b, double t) { return a + (b - a) * t; }
struct Quat { double x = 0, y = 0, z = 0, w = 1; Quat operator*(const Quat& b) const { return { w * b.x + x * b.w + y * b.z - z * b.y, w * b.y - x * b.z + y * b.w + z * b.x, w * b.z + x * b.y - y * b.x + z * b.w, w * b.w - x * b.x - y * b.y - z * b.z }; } V3 turn(V3 v) const { V3 q{ x, y, z }, t = cross(q, v) * 2; return v + t * w + cross(q, t); } };
inline Quat about(int axis, double a) { double s = std::sin(a / 2); return { axis == 0 ? s : 0, axis == 1 ? s : 0, axis == 2 ? s : 0, std::cos(a / 2) }; }
// everything the camera, the pictures and the sound need to know about one car, whoever drives it
struct View { int car = 0; int under[4] = {}; /* what each wheel stands on: tp::Under */ double x = 0, y = 0, z = 0, yaw = 0, speed = 0, roll = 0, pitch = 0, pitchG = 0, bankG = 0, steer = 0, rs = 0, spin[4] = {}, w = 0, brake = 0, rpm = 900, load = 0, boost = 0, ay = 0, ax = 0, s = 0, d = 0, heave = 0, slip = 0, tyre[4][4] = {} /* each wheel's slip, drive, skid and load, for native/sound/tyre.h */, smoke[2] = {} /* rear left, rear right: 0..1 */, skid = 0 /* from where it points to where it goes, radians */; int gear = 1, shiftN = 0; bool shifting = false, up = false, off = false; };
using Opts = std::map<std::string, double>;
class Rig {
public:
	std::string kind; Opts o; V3 p, l, vel, pos, fwd{ 0, 0, 1 }, up{ 0, 1, 0 }; double fov = 45, ap = 0, fo = 8, shake = 1, near = .12, shiftX = 0, shiftY = 0; bool inside = false, hasFix = false; V3 fix;
	struct Free { double x = 0, y = 0, w = 1, h = .72; } free; // the part of the view no panel covers
	void cut(const std::string& kind, const Opts& o = {});
	// st: the car it follows. frame: the part of the cabin picture on screen (Cabin::frame). True on a cut
	bool update(double dt, const View& st, const std::vector<View>& all, const tp::Track& tr, double W, double H, double time, const float* frame);
	V3 right() const { return norm(cross(fwd, up)); }
private:
	bool sees(const tp::Track& tr, V3 from, V3 car, int hint) const; double lost = 0, held = 0; void stand(const View& st, const tp::Track& tr, double sp);
	double t = 0, yaw = 0, fv = 0, back = 0 /* 1 in reverse */; bool fresh = true, hasYaw = false; double q(const char* k, double d) const { auto i = o.find(k); return i == o.end() ? d : i->second; } bool has(const char* k) const { return o.count(k) > 0; }
};
