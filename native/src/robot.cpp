#include "robot.h"
#include <algorithm>
#include <sstream>
#include <unistd.h>
static wi::Timer wall, beat;
void Robot::read(const std::string& t) { std::stringstream s(t); std::string l; while (std::getline(s, l, ';')) { std::stringstream w(l); std::vector<std::string> v; std::string x; while (w >> x) v.push_back(x); if (v.size()) steps.push_back(v); } }
static double chip = 0;
static int find(const char* const* L, int n, const std::string& s) { for (int i = 0; i < n; i++) if (s == L[i]) return i; return 0; }
void Robot::before(Game& g) {
	static const char *R[] = { "bigsur", "drag", "ring", "laguna", "sebring", "vir", "roadamerica" }, *C[] = { "t", "s", "g" }, *K[] = { "driver", "cabin", "chase", "low", "hood", "wheel", "side", "drone", "orbit", "track", "film" }; static const int32_t O[] = { 0, 1, 2 }; TPSnapshot s; g.snapshot(s); if (s.mode == TP_BOOT || s.mode == TP_LOAD || s.card) return;
	while (at < steps.size() && left <= 0) { const auto& q = steps[at]; auto n = [&](size_t i, double d = 0) { return i < q.size() ? atof(q[i].c_str()) : d; }; const std::string& c = q[0]; if (c == "shot" || c == "time") return; at++;
		if (c == "drive") { TPDrive d{}; d.road = find(R, 7, q[1]); d.car = find(C, 3, q[2]); d.easy = q[3] == "easy"; d.start = (float)n(4, -1); d.rivals = q.size() < 6; d.stability = 1; d.camera = 2; tp_drive(&d); return; }
		if (c == "home") { tp_home(find(C, 3, q[1])); return; } if (c == "film") { tp_film(O); return; } if (c == "podium") { tp_podium(O); return; } if (c == "jump") g.jump((int)n(1)); if (c == "run") left = n(1); if (c == "hold") g.hand = { (float)n(1), (float)n(2), (float)n(3), 0, 0 }; if (c == "cam") tp_camera(find(K, 11, q[1])); if (c == "easy") tp_easy((int)n(1)); if (c == "pause") tp_pause((int)n(1)); if (c == "paint") tp_paint(find(C, 3, q[1]), (int)n(2), (int)n(3), (int)n(4)); if (c == "clear") tp_clear(n(1), n(2), n(3), n(4)); if (c == "at") { g.rig.cut("at", { { "x", n(1) }, { "y", n(2) }, { "z", n(3) }, { "tx", n(4) }, { "ty", n(5) }, { "tz", n(6) }, { "fov", n(7, 40) } }); } if (c == "real") { g.fixed = false; slow = n(1); beat.record(); } if (c == "level") g.level((int)n(1)); if (c == "auto") { g.automatic = true; g.pacer.prefer((int)n(1)); g.pacer.now = -1; } if (c == "calm") tp_calm((int)n(1)); if (c == "reset") tp_reset(); if (c == "set") retune(q[1], (float)n(2)); if (c == "shift") tp_shift((int)n(1));
		if (c == "prof") { if (n(1)) wi::profiler::SetEnabled(true); else wilog("PROF %s", wi::profiler::Report().c_str()); } // prof 1 ; run 2 ; prof 0 : what each part costs
		if (c == "bake") wi::resourcemanager::ForEachTexture([](const std::string& f, const wi::graphics::Texture& T) { if (!f.ends_with(".dds") && wi::graphics::IsFormatBlockCompressed(T.desc.format)) wilog("BAKE %s %ux%u %d %s", f.c_str(), T.desc.width, T.desc.height, (int)T.desc.format, wi::helper::saveTextureToFile(T, f + ".dds") ? "ok" : "FAILED"); }); // the pictures as the graphics card holds them, saved beside the originals
		if (c == "say") wilog("SAY wall %.2f mode %d car %d gear %d %.1f m/s rpm %.0f s %.0f time %.2f place %d/%d gaps %.0f %.0f flow %.2f note %d finished %d film %.3f shot %d", wall.elapsed_milliseconds() / 1000, s.mode, s.car, s.gear, s.speed, s.rpm, s.cars[0].s, s.time, s.place, s.ncars, s.cars[1].gap, s.cars[2].gap, s.flow, s.noteN, s.finished, s.film, s.shot);
	}
	if (at >= steps.size() && left <= 0) done = true;
}
void Robot::after(Game& g) { // real ms : real time from here on, each picture held back by ms, as on a slow machine
	if (slow) usleep(useconds_t(slow * 1000)); double e = 1 / 60.; if (!g.fixed) { e = beat.elapsed_milliseconds() / 1000; beat.record(); } if (left > 0) { left -= e; return; } if (at >= steps.size() || wi::renderer::IsPipelineCreationActive()) return; const auto& q = steps[at]; if (q[0] == "shot") { const std::string f = out + q[1] + ".png"; wilog("SHOT %s %s", q[1].c_str(), g.picture(f) ? "saved" : "FAILED"); at++; }
	if (q[0] == "time") { if (ms.empty()) { clock.record(); chip = 0; g.worked = 0; } else chip += g.worked; ms.push_back(clock.elapsed_milliseconds()); clock.record(); if (ms.size() < 200) return; std::sort(ms.begin(), ms.end()); wilog("TIME %s chip %.2f ms, median %.2f ms, slowest tenth %.2f ms, %ux%u inside %ux%u", q[1].c_str(), chip / 199, ms[100], ms[180], g.GetPhysicalWidth(), g.GetPhysicalHeight(), g.GetInternalResolution().x, g.GetInternalResolution().y); ms.clear(); at++; }
}
