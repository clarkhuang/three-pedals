// Reads the meshes, materials and nodes written by native/tools/pack.js into the engine's scene.
#pragma once
#include "WickedEngine.h"
#include "json.h"
struct Pack {
	Json j; wi::vector<uint8_t> bin; std::string dir; wi::vector<wi::ecs::Entity> mats, nodes, objects; wi::ecs::Entity root = wi::ecs::INVALID_ENTITY; std::map<std::string, std::vector<wi::ecs::Entity>> tags; // materials by what they are for
	bool open(wi::scene::Scene& S, const std::string& dir, const std::string& name); // files and materials only
	wi::ecs::Entity merged(wi::scene::Scene& S, const std::string& start, const XMFLOAT3& tint); // every mesh whose name starts so, as one
	bool load(wi::scene::Scene& S, const std::string& dir, const std::string& name, bool moving);
	template<class T> const T* at(const Json& off) const { return (const T*)(bin.data() + (size_t)off.n); }
};
