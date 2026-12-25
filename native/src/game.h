// The game: 1.x's main.js in C++. Who drives, who wins, what the film shows, and the answers bridge.h gives the screens.
#pragma once
#include "stage.h"
#include "pace.h"
#include "../core/race.h"
#include "../app/bridge.h"
struct Actor { int car = 0; std::unique_ptr<tp::Rail> r; std::unique_ptr<tp::Car> k; View v; double rel = 0; int shifts = 0; }; // rel: metres ahead of the player
struct Game : Stage {
	void begin(const std::string& data); void Update(float dt) override;
	// commands: see bridge.h
	void home(int car); void drive(const TPDrive& d); void film(const int32_t o[3]); void podiumMode(const int32_t o[3]); void skip(); void pause(bool on); void reset(); void shift(int dir); void setEasy(bool on); void assist(int stability, bool lift, bool drift); void help(); void view(int cam); void paint(int car, int p, bool satin, int build); void quality(int q); void snapshot(TPSnapshot& s) const;
	TPInput hand{}; bool calm = false, paused = false, fixed = false; int mode = TP_BOOT; bool covered() const { return paused && (mode == TP_HOME || mode == TP_PODIUM); } // nothing needs drawing
	void jump(int shot); // test: straight to a shot of the film
	Pace pacer; bool automatic = true; double worked = 0; /* ms, the last picture */ void fit(wi::Application& app, bool now = false); // sizes the picture to the window and to what the chip can do. The host calls it once a frame, and with `now` when the window changed
	std::vector<Actor> act;
private:
	enum Goal { NONE, HOME, DRIVE, FILM, PODIUM } goal = HOME; bool placed = false, card = false; int focus = 0, paints[3] = { TP_VANADIUM, TP_GENTIAN, TP_ICE }; bool satins[3] = {}; int builds[3] = {}; double time = 0, ts = 1, fade = 0, fadeTo = 0, bar = 0; std::string where = "bigsur"; int homeCar = 0, order[3] = { 0, 1, 2 };
	TPDrive trip{}; std::unique_ptr<tp::Easy> easy; std::unique_ptr<tp::Race> contest; double lapT = 0, safeS = 0, stuckT = 0, askT = 0, wrongT = 0, cineT = 0, given[3] = {}; bool over = false, full = false, cine = false; int cam = 2, cineI = -1, note = 0, noteN = 0, noteV = 0, heard = 0, bumps = 0, place = 1; float bump = 0; double cleanShare = 1, lettingT = 0, savingT = 0; int letting = 0;
	struct { int phase = 0, shot = -1; double clock = 0, t = 0, T = 0, d = 0, slow = 1, goalT = 1e9, out[3] = {}; } fl; Json reel;
	CabinView cv{};
	void start(Goal g, const std::string& road); void put(); void run(); Actor rail(int car, double s, double bias = 0, double v = -1); Actor& get(int car); void seeRail(Actor& a); void seeCar(Actor& a); void say(int n, int v = 0) { note = n; noteV = v; noteN++; } void homeCut();
	void stepDrive(double dt); void grid(); void shot(int k); void stepFilm(double dt); void stepLap(); double along(const Actor& a) const { return a.r->s + a.r->lap * road->track.length; } void gaps(double u, double g[3]) const; void sound(double dt); void pace(float dt);
	const tp::Line& prof(int c) const { return road->prof.prof.at(cars.all[c].id); }
};
extern Game* game; // the one the bridge speaks to
