// The engine test: one car on one road, set up from the command line, that saves its own pictures and times its own frames.
#pragma once
#include "forest.h"
#include "cabin.h"
struct ProofPath : wi::RenderPath3D {
	struct Shot { float s, d; XMFLOAT3 eye, at; float fov; std::string file, set; };
	std::vector<Shot> shots; Pack road, car; Forest forest; Cabin cabin; std::string roadId = "sebring", carId = "t"; std::string data; size_t cur = 0; int frame = 0, settle = 90; bool timing = false, done = false, started = false; int level = 2; std::vector<double> ms; std::map<std::string, float> opt; float o(const char* k, float d) const { auto i = opt.find(k); return i == opt.end() ? d : i->second; } wi::Timer clock; wi::ecs::Entity sun = wi::ecs::INVALID_ENTITY;
	void Load() override; void Update(float dt) override; void quality(int q); void aim(const Shot& s); void sets(const std::string& t); void light(); void after(); // after a frame has been drawn
};
struct Proof : wi::Application { ProofPath path; void Initialize() override; void args(int c, char** v); };
