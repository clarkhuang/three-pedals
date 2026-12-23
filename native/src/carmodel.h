// One of the three cars in the scene: where it stands, how its wheels and body move, its paint and its lamps.
#pragma once
#include "pack.h"
#include "rig.h"
struct CarModel {
	Pack pack; bool shown = true, braking = false, casting[4] = { true, true, true, true }; std::string id; wi::ecs::Entity node[17]; // node: body, then wheel, spin, cast, blur for each corner
	void load(wi::scene::Scene& S, const std::string& data, const std::string& id);
	void show(wi::scene::Scene& S, bool on);
	void pose(wi::scene::Scene& S, const View& v);
	void paint(wi::scene::Scene& S, int paint, bool satin, int build = 0); // paint: the order of PAINTS in js/carbody.js, which bridge.h keeps. build: 0 the owner's car, 1 the fully optioned one (LOADED in js/specs.js)
	XMFLOAT3 colour{ .1f, .1f, .1f }; // as the cabin's own painted trim needs it
	std::vector<std::vector<wi::ecs::Entity>> parts; // objects by node: 0 the body, then the wheels
	int build = 0; std::vector<std::vector<int>> only; // which build has each of them; -1: both
	void draw(wi::scene::Scene& S, int n, bool on);
private:
};
// the game's axes to the engine's: x changes sign, and with it every turn about y and z
inline XMFLOAT3 xyz(V3 p) { return XMFLOAT3((float)-p.x, (float)p.y, (float)p.z); } inline XMFLOAT4 quat(Quat q) { return XMFLOAT4((float)q.x, (float)-q.y, (float)-q.z, (float)q.w); }
