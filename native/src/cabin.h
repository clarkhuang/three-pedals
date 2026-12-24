// The driver's view (1.x's cabin.js): Porsche's cabin renders in layers, drawn by one shader over the finished picture.
#pragma once
#include "WickedEngine.h"
#include <string>
#include <vector>
// steer, ax, ay, s as the 1.x physics has them; speed in m/s; gear -1 is reverse; paint is linear; calm stops the shake
struct CabinView { char car; double rpm, mph, boost, ax, ay, steer, s, speed; int gear; bool shifting; float paint[3]; float light, dapple; float sunT[3]; double time; bool calm; };
class Cabin {
public:
	bool load(const std::string& data /* build/native */);
	// the part of the 1920x1080 cabin picture that fills a W x H screen; the 3D camera is this window of a 56 degree, 16:9 lens. mode 0 driver, 1 whole cabin
	struct Frame { float x, y, w, h; }; static Frame frame(float W, float H, int mode);
	void update(const CabinView& v, int mode, float dt);
	void draw(wi::graphics::CommandList cmd, const wi::Canvas& canvas); // in Compose, over the finished picture and under the HUD
	void mirror(const XMFLOAT3& pos, const XMFLOAT3& dir); // every frame before the path's Update; the road behind is redrawn every third call
private:
	CabinView v{}; int mode = 0, mirrorTick = 0, drawTick = 0, gw = 0, gh = 0; float knob[2] = {}, redline[3] = {}; wi::Resource base[3], wheel[3], mask; wi::graphics::Shader vs, ps; wi::graphics::PipelineState pso; wi::ecs::Entity cam = wi::ecs::INVALID_ENTITY; std::vector<uint32_t> dials;
	void gauge(int W, int H);
};
