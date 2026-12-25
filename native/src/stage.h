// The picture: one road with its light, trees and painted line, the three cars, the podium, and the lens the game points at them.
#pragma once
#include "forest.h"
#include "carmodel.h"
#include "cabin.h"
#include "../core/easy.h"
#include "../core/guide.h"
#include "../core/rail.h"
#include <atomic>
#include <memory>
#include <thread>
struct Road { // built on its own thread in a scene of its own, then merged into the one on screen
	std::string id; Pack pack; Forest forest; Turf turf; tp::Track track; tp::Line line; tp::Profiles prof; std::unique_ptr<tp::Guide> guide; wi::scene::Scene scene; std::vector<wi::ecs::Entity> all, lines; wi::ecs::Entity painted = wi::ecs::INVALID_ENTITY; bool ok = false;
	double finish = 160, homeS = 0, homePace = .7; float expo = 1;
	void load(const std::string& data, const std::string& id, const tp::Cars& cars, int trees, std::atomic<float>& progress);
};
// numbers being tuned by eye, set from a script: tune("name", the usual value)
float tune(const char* name, float usual); void retune(const std::string& name, float v);
struct Stage : wi::RenderPath3D {
	std::string data; tp::Cars cars; CarModel car[3]; Cabin cabin; std::unique_ptr<Road> road; Rig rig;
	std::atomic<float> progress{ 0 }; // of the road being loaded
	void setup(const std::string& data); // begin loading the cars and the cabins, on a thread
	bool built(); // they are here
	bool garage() const { return !!lot; }
	bool loading() const { return boot.joinable() || job.joinable(); } // a thread of ours is at work
	void want(const std::string& road); // begin loading, or carry on with the one we have
	bool here(const std::string& road); // it is in the scene
	bool ready(const std::string& road) { return here(road) && fresh == 0; } // and has been drawn a few times behind the card
	bool failed(const std::string& r) const { return bad == r; }
	void level(int l); int levels = 0, now = -1; // see LEVELS in stage.cpp
	struct Look { std::vector<View> cars; int focus = 0; bool cut = false, guide = false, inside = false; double dt = 0, time = 0, fade = 1, bar = 0, blur = 1, flow = 0; float light = 1.25f, dapple = .1f; const CabinView* cabin = nullptr; int cabinMode = 0; } look; // what the game wants seen, set before every Update
	void podium(const int order[3], View at[3]); void endPodium(); void confetti(double dt, double t, bool still); bool hasPodium() const { return !stand.empty(); }
	void smoke(const View& v, double dt); // off the rear tyres, when they slide
	bool picture(const std::string& file); // what is on screen without the menus, to a file
	void Update(float dt) override; void Compose(wi::graphics::CommandList cmd) const override;
private:
	std::thread job, boot; std::atomic<bool> parked{ false }; std::unique_ptr<wi::scene::Scene> lot; std::unique_ptr<Road> coming; std::atomic<bool> done{ false }; std::string asked, bad; int fresh = 0; wi::ecs::Entity probe = wi::ecs::INVALID_ENTITY; std::vector<wi::ecs::Entity> stand, bits; std::vector<XMFLOAT4> fall; wi::ecs::Entity puff = wi::ecs::INVALID_ENTITY; double owed[2] = {}; XMFLOAT3 standAt; float standYaw = 0;
	void drop();
};
// a sign painted with CoreText: red or dark, a number and a name. Straight-alpha RGBA
wi::graphics::Texture sign(const std::string& number, const std::string& name, bool red, float w, float h);
