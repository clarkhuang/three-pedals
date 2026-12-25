// Every tree on a road. All of them go to the GPU once as flat pictures; the nearest ones are swapped for real branches and leaves.
#pragma once
#include "pack.h"
struct Forest {
	struct Kind { wi::ecs::Entity mesh; float height = 0; wi::vector<wi::ecs::Entity> pool; };
	struct Tree { XMFLOAT3 p; float h, yaw; int kind; };
	struct Stand { wi::ecs::Entity mesh; wi::vector<wi::ecs::Entity> pool; }; std::vector<Stand> stands; // a crown of a hundred triangles with holes in it, never seen itself: the paint reflects it, and past the nearest shadow map it casts the tree's shadow. Real leaves there, layer over layer, took a third of the time on a forest road, and made one picture in thirty four times as slow
	Pack pack; std::vector<Kind> kinds; std::vector<Tree> trees; std::unordered_map<uint64_t, std::vector<int>> grid; XMFLOAT3 last = XMFLOAT3(1e9f, 0, 0); float swap = 70, near = 1, had = 1; int maps = 4, hadMaps = 0; /* shadow maps of the sun */ int count = 0; // near: share of `swap` within which trees are real branches
	void load(wi::scene::Scene& S, const std::string& data, const Pack& road, float reach, float swap, int pool);
	void update(wi::scene::Scene& S, const XMFLOAT3& eye);
};
// Grass beside the road, grown on the graphics card from the verges. Only the stretches near the camera hold any
struct Turf {
	struct Patch { wi::ecs::Entity e; wi::primitive::AABB box; bool on = false; float more = 1; }; std::vector<Patch> patches; XMFLOAT3 last = XMFLOAT3(1e9f, 0, 0); uint32_t many = 0; float reach = 80; // many: tufts on one stretch of verge, about 2500 square metres
	void load(wi::scene::Scene& S, const Pack& road, const std::string& tex);
	void update(wi::scene::Scene& S, const XMFLOAT3& eye, uint32_t many, float reach);
};
